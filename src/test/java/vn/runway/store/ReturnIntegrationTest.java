package vn.runway.store;

import static org.assertj.core.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.*;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import vn.runway.store.dto.Requests;
import vn.runway.store.model.*;
import vn.runway.store.repository.*;
import vn.runway.store.service.OrderService;

@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:h2:mem:runway-test;MODE=MySQL;DB_CLOSE_DELAY=-1",
    "spring.jpa.hibernate.ddl-auto=validate"})
@AutoConfigureMockMvc
@Transactional
class ReturnIntegrationTest {
  static final String USER = "demo@runway.local", ADMIN = "admin@runway.local";
  static final String REASON = "The item does not fit as expected.";
  @Autowired MockMvc mvc;
  @Autowired ObjectMapper json;
  @Autowired OrderService checkout;
  @Autowired AccountRepository accounts;
  @Autowired VariantRepository variants;
  @Autowired OrderRepository orders;
  @Autowired OrderReturnRepository returns;
  @Autowired ReturnEventRepository events;
  @Autowired InventoryMovementRepository movements;
  @Autowired AuditEventRepository audit;
  @Autowired OrderStatusHistoryRepository history;

  Long variant() { return variants.findByProductIdOrderByIdAsc(2026009L).get(0).id; }
  Account buyer() { return accounts.findByEmail(USER).orElseThrow(); }
  Account admin() { return accounts.findByEmail(ADMIN).orElseThrow(); }

  ShopOrder place(boolean delivered, String code) {
    var result = checkout.checkout(buyer(), Map.of(variant(), 2),
        new Requests.Checkout("Return fixture", "0912345678", "12 Test Street, Hanoi", "",
            UUID.randomUUID().toString(), code)).order();
    if (delivered)
      for (var state : List.of("CONFIRMED", "SHIPPED", "DELIVERED"))
        checkout.change(result.id, state, admin(), true);
    return result;
  }

  String body(String key, String value) throws Exception {
    return json.writeValueAsString(Map.of(key, value));
  }

  void request(Long id) throws Exception {
    mvc.perform(post("/api/orders/{id}/return", id).with(user(USER)).with(csrf())
        .contentType("application/json").content(body("reason", REASON)))
        .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("REQUESTED"));
  }

  void action(Long id, String action) throws Exception {
    mvc.perform(put("/api/admin/orders/{id}/return", id)
        .with(user(ADMIN).roles("ADMIN")).with(csrf()).contentType("application/json")
        .content(json.writeValueAsString(Map.of("action", action, "note", "Fixture " + action))))
        .andExpect(status().isOk());
  }

  @Test
  void completeReturnRestocksOnceAndRecordsSimulatedNetMerchandiseRefund() throws Exception {
    var order = place(true, "STUDIO10");
    long originalTotal = order.total;
    request(order.id);
    long refund = order.subtotal - order.discount;
    var v = variants.findById(variant()).orElseThrow();
    v.price = 1200000;
    variants.saveAndFlush(v);
    action(order.id, "APPROVE");
    assertThat(variants.findById(v.id).orElseThrow().stock).isEqualTo(18);
    action(order.id, "RECEIVE");
    action(order.id, "RECEIVE");
    assertThat(variants.findById(v.id).orElseThrow().stock).isEqualTo(20);
    action(order.id, "SIMULATE_REFUND");
    action(order.id, "SIMULATE_REFUND");
    mvc.perform(get("/api/orders/{id}/return", order.id).with(user(USER)))
        .andExpect(jsonPath("$.status").value("REFUND_SIMULATED"))
        .andExpect(jsonPath("$.refundAmount").value(refund))
        .andExpect(jsonPath("$.refundMode").value("SIMULATED"))
        .andExpect(jsonPath("$.events.length()").value(4));
    assertThat(movements.count()).isEqualTo(2);
    assertThat(movements.findAll().stream().mapToInt(m -> m.delta).sum()).isZero();
    assertThat(audit.count()).isEqualTo(4);
    assertThat(orders.findById(order.id).orElseThrow().total).isEqualTo(originalTotal);
    assertThat(orders.findById(order.id).orElseThrow().status).isEqualTo("DELIVERED");
  }

  @Test
  void deliveryChargeIsRetainedAndReportsSubtractCreditOnRefundDay() throws Exception {
    var order = checkout.checkout(buyer(), Map.of(variant(), 1),
        new Requests.Checkout("Return fixture", "0912345678", "12 Test Street, Hanoi", "",
            UUID.randomUUID().toString())).order();
    for (var state : List.of("CONFIRMED", "SHIPPED", "DELIVERED"))
      checkout.change(order.id, state, admin(), true);
    request(order.id);
    action(order.id, "APPROVE");
    action(order.id, "RECEIVE");
    mvc.perform(get("/api/admin/dashboard").with(user(ADMIN).roles("ADMIN")))
        .andExpect(jsonPath("$.revenue").value(920000))
        .andExpect(jsonPath("$.returnPending").value(1));
    action(order.id, "SIMULATE_REFUND");
    mvc.perform(get("/api/admin/dashboard").with(user(ADMIN).roles("ADMIN")))
        .andExpect(jsonPath("$.grossRevenue").value(920000))
        .andExpect(jsonPath("$.simulatedRefunds").value(890000))
        .andExpect(jsonPath("$.revenue").value(30000))
        .andExpect(jsonPath("$.returnPending").value(0));
    String day = LocalDate.now(ZoneOffset.UTC).toString();
    mvc.perform(get("/api/admin/reports/sales?from=" + day + "&to=" + day)
        .with(user(ADMIN).roles("ADMIN")))
        .andExpect(jsonPath("$.days[0].orders").value(1))
        .andExpect(jsonPath("$.days[0].grossRevenue").value(920000))
        .andExpect(jsonPath("$.days[0].simulatedRefunds").value(890000))
        .andExpect(jsonPath("$.days[0].revenue").value(30000));
  }

  @Test
  void refundsAreReportedOnSimulationDayWithoutRewritingOriginalDelivery() throws Exception {
    var order = place(true, "");
    var yesterday = Instant.now().minus(2, java.time.temporal.ChronoUnit.DAYS);
    for (var event : history.findByOrderIdOrderByIdAsc(order.id)) {
      event.createdAt = yesterday;
      history.save(event);
    }
    history.flush();
    request(order.id);
    action(order.id, "APPROVE");
    action(order.id, "RECEIVE");
    action(order.id, "SIMULATE_REFUND");
    String day = LocalDate.now(ZoneOffset.UTC).toString();
    mvc.perform(get("/api/admin/reports/sales?from=" + day + "&to=" + day)
        .with(user(ADMIN).roles("ADMIN")))
        .andExpect(jsonPath("$.days[0].orders").value(0))
        .andExpect(jsonPath("$.days[0].grossRevenue").value(0))
        .andExpect(jsonPath("$.days[0].simulatedRefunds").value(order.subtotal))
        .andExpect(jsonPath("$.days[0].revenue").value(-order.subtotal));
    String oldDay = yesterday.atZone(ZoneOffset.UTC).toLocalDate().toString();
    mvc.perform(get("/api/admin/reports/sales?from=" + oldDay + "&to=" + oldDay)
        .with(user(ADMIN).roles("ADMIN")))
        .andExpect(jsonPath("$.days[0].orders").value(1))
        .andExpect(jsonPath("$.days[0].grossRevenue").value(order.total))
        .andExpect(jsonPath("$.days[0].simulatedRefunds").value(0))
        .andExpect(jsonPath("$.days[0].revenue").value(order.total));
  }

  @Test
  void customerPayloadCannotSetRefundValueOrState() throws Exception {
    var order = place(true, "STUDIO10");
    mvc.perform(post("/api/orders/{id}/return", order.id).with(user(USER)).with(csrf())
        .contentType("application/json").content(json.writeValueAsString(Map.of(
            "reason", REASON, "refundAmount", 999999999, "status", "REFUND_SIMULATED"))))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("REQUESTED"))
        .andExpect(jsonPath("$.refundAmount").value(order.subtotal - order.discount));
    assertThat(returns.simulatedRefunds()).isZero();
    assertThat(movements.count()).isEqualTo(1);
  }

  @Test
  void ownerCannotAccessOrRequestAnotherCustomersReturn() throws Exception {
    var order = place(true, "");
    request(order.id);
    mvc.perform(get("/api/orders/{id}/return", order.id).with(user(ADMIN)))
        .andExpect(status().isNotFound());
    mvc.perform(post("/api/orders/{id}/return", order.id).with(user(ADMIN)).with(csrf())
        .contentType("application/json").content(body("reason", REASON)))
        .andExpect(status().isNotFound());
    mvc.perform(get("/api/me/orders").with(user(ADMIN)))
        .andExpect(jsonPath("$.totalElements").value(0));
    mvc.perform(get("/api/me/orders").with(user(USER)))
        .andExpect(jsonPath("$.items[0].returnRequest.status").value("REQUESTED"));
  }

  @Test
  void csrfAuthenticationAndAdminRoleAreRequired() throws Exception {
    var order = place(true, "");
    mvc.perform(get("/api/orders/{id}/return", order.id)).andExpect(status().isUnauthorized());
    mvc.perform(post("/api/orders/{id}/return", order.id).with(user(USER))
        .contentType("application/json").content(body("reason", REASON)))
        .andExpect(status().isForbidden());
    request(order.id);
    mvc.perform(put("/api/admin/orders/{id}/return", order.id).with(user(USER)).with(csrf())
        .contentType("application/json").content("{\"action\":\"APPROVE\",\"note\":\"Test note\"}"))
        .andExpect(status().isForbidden());
    mvc.perform(put("/api/admin/orders/{id}/return", order.id).with(user(ADMIN).roles("ADMIN"))
        .contentType("application/json").content("{\"action\":\"APPROVE\",\"note\":\"Test note\"}"))
        .andExpect(status().isForbidden());
    assertThat(events.count()).isEqualTo(1);
  }

  @Test
  void onlyDeliveredOrdersCanBeReturned() throws Exception {
    var order = place(false, "");
    for (String state : List.of("PLACED", "CONFIRMED", "SHIPPED")) {
      if (!state.equals("PLACED")) checkout.change(order.id, state, admin(), true);
      mvc.perform(post("/api/orders/{id}/return", order.id).with(user(USER)).with(csrf())
          .contentType("application/json").content(body("reason", REASON)))
          .andExpect(status().isBadRequest());
    }
    assertThat(returns.count()).isZero();
  }

  @Test
  void cancelledOrdersCannotBeReturned() throws Exception {
    var order = place(false, "");
    checkout.change(order.id, "CANCELLED", buyer(), false);
    mvc.perform(post("/api/orders/{id}/return", order.id).with(user(USER)).with(csrf())
        .contentType("application/json").content(body("reason", REASON)))
        .andExpect(status().isBadRequest());
    assertThat(returns.count()).isZero();
  }

  @Test
  void rejectsSkippedAndTerminalTransitionsWithoutSideEffects() throws Exception {
    var order = place(true, "");
    request(order.id);
    for (var action : List.of("RECEIVE", "SIMULATE_REFUND"))
      mvc.perform(put("/api/admin/orders/{id}/return", order.id)
          .with(user(ADMIN).roles("ADMIN")).with(csrf()).contentType("application/json")
          .content(json.writeValueAsString(Map.of("action", action, "note", "Invalid skip"))))
          .andExpect(status().isConflict());
    action(order.id, "REJECT");
    mvc.perform(put("/api/admin/orders/{id}/return", order.id)
        .with(user(ADMIN).roles("ADMIN")).with(csrf()).contentType("application/json")
        .content("{\"action\":\"APPROVE\",\"note\":\"Cannot reopen\"}"))
        .andExpect(status().isConflict());
    assertThat(variants.findById(variant()).orElseThrow().stock).isEqualTo(18);
    assertThat(movements.count()).isEqualTo(1);
    assertThat(returns.simulatedRefunds()).isZero();
    assertThat(events.count()).isEqualTo(2);
  }

  @Test
  void retriesAreIdempotentButChangedPayloadsConflict() throws Exception {
    var order = place(true, "");
    request(order.id);
    request(order.id);
    mvc.perform(post("/api/orders/{id}/return", order.id).with(user(USER)).with(csrf())
        .contentType("application/json").content(body("reason", "A different return reason.")))
        .andExpect(status().isConflict());
    action(order.id, "APPROVE");
    action(order.id, "RECEIVE");
    action(order.id, "APPROVE"); // Delayed successful retry remains safe after progress.
    mvc.perform(put("/api/admin/orders/{id}/return", order.id)
        .with(user(ADMIN).roles("ADMIN")).with(csrf()).contentType("application/json")
        .content("{\"action\":\"APPROVE\",\"note\":\"Changed approval note\"}"))
        .andExpect(status().isConflict());
    assertThat(returns.count()).isEqualTo(1);
    assertThat(events.count()).isEqualTo(3);
    assertThat(movements.count()).isEqualTo(2);
  }

  @Test
  void inputBoundsAndUnknownActionsAreRejected() throws Exception {
    var order = place(true, "");
    for (String reason : List.of("short", " ".repeat(20), "x".repeat(501)))
      mvc.perform(post("/api/orders/{id}/return", order.id).with(user(USER)).with(csrf())
          .contentType("application/json").content(body("reason", reason)))
          .andExpect(status().isBadRequest());
    request(order.id);
    for (String input : List.of("{\"action\":\"REFUND\",\"note\":\"Test note\"}",
        "{\"action\":\"APPROVE\",\"note\":\"  \"}"))
      mvc.perform(put("/api/admin/orders/{id}/return", order.id)
          .with(user(ADMIN).roles("ADMIN")).with(csrf()).contentType("application/json").content(input))
          .andExpect(status().isBadRequest());
    assertThat(events.count()).isEqualTo(1);
  }

  @Test
  void missingReturnsAndOrdersAreNotFound() throws Exception {
    var order = place(true, "");
    mvc.perform(get("/api/orders/{id}/return", order.id).with(user(USER)))
        .andExpect(status().isNotFound());
    mvc.perform(get("/api/orders/999999/return").with(user(USER)))
        .andExpect(status().isNotFound());
    mvc.perform(put("/api/admin/orders/{id}/return", order.id)
        .with(user(ADMIN).roles("ADMIN")).with(csrf()).contentType("application/json")
        .content("{\"action\":\"APPROVE\",\"note\":\"No case exists\"}"))
        .andExpect(status().isNotFound());
  }
}
