package vn.runway.store.repository;

import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.runway.store.model.ReturnEvent;

public interface ReturnEventRepository extends JpaRepository<ReturnEvent, Long> {
  List<ReturnEvent> findByReturnIdOrderByIdAsc(Long returnId);

  List<ReturnEvent> findByReturnIdInOrderByIdAsc(Collection<Long> returnIds);

  Optional<ReturnEvent> findByReturnIdAndAction(Long returnId, String action);
}
