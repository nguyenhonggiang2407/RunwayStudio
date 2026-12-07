package vn.runway.store.repository;

import java.time.Instant;
import java.util.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import vn.runway.store.model.OrderReturn;

public interface OrderReturnRepository extends JpaRepository<OrderReturn, Long> {
  Optional<OrderReturn> findByOrderId(Long orderId);

  List<OrderReturn> findByOrderIdIn(Collection<Long> orderIds);

  long countByStatusIn(Collection<String> statuses);

  @Query("select coalesce(sum(r.refundAmount),0) from OrderReturn r where r.status='REFUND_SIMULATED'")
  long simulatedRefunds();

  @Query(
      "select function('date',r.refundedAt),sum(r.refundAmount) from OrderReturn r"
          + " where r.status='REFUND_SIMULATED' and r.refundedAt>=:from and r.refundedAt<:to"
          + " group by function('date',r.refundedAt) order by function('date',r.refundedAt)")
  List<Object[]> refunds(@Param("from") Instant from, @Param("to") Instant to);
}
