package vn.runway.store.service;

import java.time.Instant;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.runway.store.dto.*;
import vn.runway.store.model.*;
import vn.runway.store.repository.*;
import vn.runway.store.web.ApiErrors.*;

/** Full-order returns. Refunds are ledger simulations; no payment provider is called. */
@Service
public class ReturnService {
  private static final Map<String, String> TARGETS =
      Map.of("APPROVE", "APPROVED", "REJECT", "REJECTED", "RECEIVE", "RECEIVED",
          "SIMULATE_REFUND", "REFUND_SIMULATED");
  private static final Map<String, Set<String>> ACTIONS =
      Map.of("REQUESTED", Set.of("APPROVE", "REJECT"), "APPROVED", Set.of("RECEIVE"),
          "RECEIVED", Set.of("SIMULATE_REFUND"));
  private final OrderRepository orders;
  private final OrderLineRepository lines;
  private final OrderReturnRepository returns;
  private final ReturnEventRepository events;
  private final VariantRepository variants;
  private final InventoryService inventory;
  private final AuditService audit;

  public ReturnService(OrderRepository o, OrderLineRepository l, OrderReturnRepository r,
      ReturnEventRepository e, VariantRepository v, InventoryService i, AuditService a) {
    orders = o;
    lines = l;
    returns = r;
    events = e;
    variants = v;
    inventory = i;
    audit = a;
  }

  @Transactional(readOnly = true)
  public Responses.ReturnDetail get(Long orderId, Account actor, boolean admin) {
    var order = orders.findById(orderId).orElseThrow(() -> new Missing("Không tìm thấy đơn hàng."));
    authorize(order, actor, admin);
    return view(returns.findByOrderId(orderId)
        .orElseThrow(() -> new Missing("Đơn hàng chưa có yêu cầu trả hàng.")));
  }

  @Transactional(readOnly = true)
  public Responses.ReturnDetail forOrder(Long orderId) {
    return returns.findByOrderId(orderId).map(this::view).orElse(null);
  }

  @Transactional(readOnly = true)
  public Map<Long, Responses.ReturnDetail> forOrders(Collection<Long> orderIds) {
    if (orderIds.isEmpty()) return Map.of();
    var cases = returns.findByOrderIdIn(orderIds);
    if (cases.isEmpty()) return Map.of();
    var grouped = new HashMap<Long, List<ReturnEvent>>();
    for (var event : events.findByReturnIdInOrderByIdAsc(cases.stream().map(r -> r.id).toList()))
      grouped.computeIfAbsent(event.returnId, id -> new ArrayList<>()).add(event);
    var result = new HashMap<Long, Responses.ReturnDetail>();
    for (var item : cases) result.put(item.orderId, view(item, grouped.getOrDefault(item.id, List.of())));
    return result;
  }

  @Transactional
  public Responses.ReturnDetail request(Long orderId, Account actor, String reason) {
    var order = orders.lockById(orderId).orElseThrow(() -> new Missing("Không tìm thấy đơn hàng."));
    authorize(order, actor, false);
    String normalized = text(reason, 10, "Lý do trả hàng cần từ 10 đến 500 ký tự.");
    var existing = returns.findByOrderId(orderId);
    if (existing.isPresent()) {
      if (!existing.get().reason.equals(normalized))
        throw new Conflict("Đơn hàng đã có yêu cầu trả hàng với lý do khác.");
      return view(existing.get());
    }
    if (!"DELIVERED".equals(order.status))
      throw new BadRequest("Chỉ có thể yêu cầu trả hàng cho đơn đã giao.");
    if (order.subtotal < 0 || order.discount < 0 || order.discount > order.subtotal)
      throw new Conflict("Giá chốt của đơn hàng không hợp lệ; cần kiểm tra trước khi trả hàng.");
    var item = new OrderReturn();
    item.orderId = orderId;
    item.reason = normalized;
    // Freeze the net merchandise value; delivery charges are not refunded in this demo policy.
    item.refundAmount = order.subtotal - order.discount;
    returns.saveAndFlush(item);
    record(item, actor.id, "REQUEST", normalized);
    return view(item);
  }

  @Transactional
  public Responses.ReturnDetail act(Long orderId, Account actor, String action, String note) {
    var order = orders.lockById(orderId).orElseThrow(() -> new Missing("Không tìm thấy đơn hàng."));
    authorize(order, actor, true);
    if (action == null || !TARGETS.containsKey(action))
      throw new BadRequest("Thao tác trả hàng không hợp lệ.");
    String normalized = text(note, 3, "Ghi chú xử lý cần từ 3 đến 500 ký tự.");
    var item = returns.findByOrderId(orderId)
        .orElseThrow(() -> new Missing("Đơn hàng chưa có yêu cầu trả hàng."));
    var replay = events.findByReturnIdAndAction(item.id, action);
    if (replay.isPresent()) {
      if (!replay.get().note.equals(normalized))
        throw new Conflict("Thao tác đã được ghi nhận với ghi chú khác.");
      return view(item);
    }
    if (!"DELIVERED".equals(order.status)
        || !ACTIONS.getOrDefault(item.status, Set.of()).contains(action))
      throw new Conflict("Không thể xử lý trả hàng ở trạng thái hiện tại.");
    if (action.equals("RECEIVE")) {
      var orderedLines = new ArrayList<>(lines.findByOrderIdOrderByIdAsc(orderId));
      if (orderedLines.isEmpty()) throw new Conflict("Đơn hàng không có dòng sản phẩm để hoàn tồn.");
      orderedLines.sort(Comparator.comparing(l -> l.variantId));
      for (var line : orderedLines) {
        if (line.quantity < 1)
          throw new Conflict("Số lượng trong đơn hàng không hợp lệ; cần kiểm tra trước khi hoàn tồn.");
        var variant = variants.lockById(line.variantId)
            .orElseThrow(() -> new Missing("Không tìm thấy phân loại cần hoàn tồn."));
        inventory.adjust(variant, line.quantity, "RETURN_RECEIVED", "RETURN", item.id, actor.id);
      }
    }
    item.status = TARGETS.get(action);
    item.reviewNote = normalized;
    item.updatedAt = Instant.now();
    if (action.equals("SIMULATE_REFUND")) item.refundedAt = item.updatedAt;
    returns.save(item);
    record(item, actor.id, action, normalized);
    return view(item);
  }

  private void authorize(ShopOrder order, Account actor, boolean admin) {
    if (actor == null || (admin ? !"ADMIN".equals(actor.role) : !order.accountId.equals(actor.id)))
      throw new Missing("Không tìm thấy đơn hàng.");
  }

  private String text(String input, int min, String error) {
    String result = input == null ? "" : input.strip();
    if (result.length() < min || result.length() > 500) throw new BadRequest(error);
    return result;
  }

  private void record(OrderReturn item, Long actor, String action, String note) {
    var event = new ReturnEvent();
    event.returnId = item.id;
    event.actorId = actor;
    event.action = action;
    event.status = item.status;
    event.note = note;
    events.saveAndFlush(event);
    audit.record(actor, "RETURN_" + action, "RETURN", item.id);
  }

  private Responses.ReturnDetail view(OrderReturn item) {
    return view(item, events.findByReturnIdOrderByIdAsc(item.id));
  }

  private Responses.ReturnDetail view(OrderReturn item, List<ReturnEvent> history) {
    return new Responses.ReturnDetail(item.id, item.orderId, item.status, item.reason,
        item.reviewNote, item.refundAmount, "SIMULATED", item.requestedAt, item.updatedAt,
        history.stream()
            .map(e -> new Responses.ReturnEvent(e.action, e.status, e.note, e.createdAt)).toList());
  }
}
