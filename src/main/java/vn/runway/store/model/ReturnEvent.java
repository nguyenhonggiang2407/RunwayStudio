package vn.runway.store.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "return_events", uniqueConstraints = @UniqueConstraint(columnNames = {"return_id", "action"}))
public class ReturnEvent {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  public Long id;

  @Column(nullable = false)
  public Long returnId;

  @Column(nullable = false)
  public Long actorId;

  @Column(nullable = false, length = 24)
  public String action;

  @Column(nullable = false, length = 24)
  public String status;

  @Column(nullable = false, length = 500)
  public String note;

  @Column(nullable = false)
  public Instant createdAt = Instant.now();
}
