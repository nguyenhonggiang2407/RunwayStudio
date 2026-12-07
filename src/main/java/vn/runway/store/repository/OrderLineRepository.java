package vn.runway.store.repository;

import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.runway.store.model.OrderLine;

public interface OrderLineRepository extends JpaRepository<OrderLine, Long> {
  List<OrderLine> findByOrderIdOrderByIdAsc(Long orderId);

  List<OrderLine> findByOrderIdInOrderByIdAsc(Collection<Long> orderIds);
}
