package vn.runway.store.service;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import java.util.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.*;
import vn.runway.store.dto.Responses;
import vn.runway.store.model.*;
import vn.runway.store.repository.*;

@ExtendWith(MockitoExtension.class)
class OrderPageTest {
  @Mock AccountRepository accounts;
  @Mock ProductRepository products;
  @Mock VariantRepository variants;
  @Mock OrderRepository orders;
  @Mock OrderLineRepository lines;
  @Mock OrderStatusHistoryRepository history;
  @Mock InventoryService inventory;
  @Mock PromotionService promotions;
  @Mock CartService carts;
  @Mock ReturnService returns;
  @InjectMocks OrderService service;

  Account buyer() {
    var buyer = new Account();
    buyer.id = 42L;
    return buyer;
  }

  List<ShopOrder> fixture(int size) {
    var result = new ArrayList<ShopOrder>();
    for (long n = 1; n <= size; n++) {
      var order = new ShopOrder();
      order.id = n;
      order.accountId = 42L;
      order.recipient = "Fixture " + n;
      result.add(order);
    }
    return result;
  }

  @ParameterizedTest
  @ValueSource(ints = {1, 12, 60})
  void customerPagesBatchAllChildrenAndKeepEachOrdersDataSeparate(int size) {
    var source = fixture(size);
    var ids = source.stream().map(o -> o.id).toList();
    when(orders.findByAccountId(eq(42L), any(Pageable.class)))
        .thenReturn(new PageImpl<>(source, PageRequest.of(1, size), size * 3L));
    var orderLines = new ArrayList<OrderLine>();
    var events = new ArrayList<OrderStatusHistory>();
    for (var order : source) {
      var line = new OrderLine();
      line.orderId = order.id;
      line.id = order.id;
      line.productName = "Product for " + order.id;
      orderLines.add(line);
      for (String state : List.of("PLACED", "CONFIRMED")) {
        var event = new OrderStatusHistory();
        event.orderId = order.id;
        event.status = state;
        events.add(event);
      }
    }
    when(lines.findByOrderIdInOrderByIdAsc(ids)).thenReturn(orderLines);
    when(history.findByOrderIdInOrderByIdAsc(ids)).thenReturn(events);
    var firstReturn = new Responses.ReturnDetail(9L, 1L, "REQUESTED", "Fixture reason",
        null, 100000, "SIMULATED", source.get(0).createdAt, source.get(0).createdAt, List.of());
    when(returns.forOrders(ids)).thenReturn(Map.of(1L, firstReturn));
    var page = service.page(buyer(), false, 1, size);
    assertThat(page.totalElements()).isEqualTo(size * 3L);
    assertThat(page.page()).isEqualTo(1);
    assertThat(page.items()).hasSize(size);
    for (var detail : page.items()) {
      assertThat(detail.items()).extracting(Responses.OrderLine::productName)
          .containsExactly("Product for " + detail.order().id());
      assertThat(detail.history()).extracting(Responses.OrderEvent::status)
          .containsExactly("PLACED", "CONFIRMED");
      assertThat(detail.returnRequest()).isEqualTo(detail.order().id() == 1L ? firstReturn : null);
    }
    verify(orders).findByAccountId(eq(42L), any(Pageable.class));
    verify(orders, never()).findAll(any(Pageable.class));
    // Read calls stay constant at page sizes 1, 12 and 60; never fall back to per-order queries.
    verify(lines).findByOrderIdInOrderByIdAsc(ids);
    verify(history).findByOrderIdInOrderByIdAsc(ids);
    verify(returns).forOrders(ids);
    verifyNoMoreInteractions(lines, history, returns);
  }

  @Test
  void adminPageUsesGlobalScopeAndMapsMissingChildRowsToEmptyLists() {
    var source = fixture(2);
    var ids = List.of(1L, 2L);
    when(orders.findAll(any(Pageable.class)))
        .thenReturn(new PageImpl<>(source, PageRequest.of(0, 12), 2));
    when(lines.findByOrderIdInOrderByIdAsc(ids)).thenReturn(List.of());
    when(history.findByOrderIdInOrderByIdAsc(ids)).thenReturn(List.of());
    when(returns.forOrders(ids)).thenReturn(Map.of());
    var page = service.page(buyer(), true, 0, 12);
    assertThat(page.items()).allSatisfy(detail -> {
      assertThat(detail.items()).isEmpty();
      assertThat(detail.history()).isEmpty();
      assertThat(detail.returnRequest()).isNull();
    });
    verify(orders, never()).findByAccountId(anyLong(), any(Pageable.class));
    verify(lines).findByOrderIdInOrderByIdAsc(ids);
    verify(history).findByOrderIdInOrderByIdAsc(ids);
    verify(returns).forOrders(ids);
    verifyNoMoreInteractions(lines, history, returns);
  }

  @Test
  void emptyPageDoesNotFetchChildrenOrLoseTotalCount() {
    when(orders.findByAccountId(eq(42L), any(Pageable.class)))
        .thenReturn(new PageImpl<>(List.of(), PageRequest.of(2, 12), 13));
    var page = service.page(buyer(), false, 2, 12);
    assertThat(page.items()).isEmpty();
    assertThat(page.totalElements()).isEqualTo(13);
    assertThat(page.totalPages()).isEqualTo(2);
    verifyNoInteractions(lines, history, returns);
  }
}
