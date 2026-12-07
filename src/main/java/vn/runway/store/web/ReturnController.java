package vn.runway.store.web;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import vn.runway.store.dto.*;
import vn.runway.store.service.*;

@RestController
public class ReturnController {
  private final ReturnService returns;
  private final CurrentAccount current;

  public ReturnController(ReturnService r, CurrentAccount a) {
    returns = r;
    current = a;
  }

  @GetMapping("/api/orders/{id}/return")
  public Responses.ReturnDetail get(@PathVariable Long id) {
    return returns.get(id, current.require(), false);
  }

  @PostMapping("/api/orders/{id}/return")
  public Responses.ReturnDetail request(@PathVariable Long id,
      @Valid @RequestBody Requests.ReturnRequest input) {
    return returns.request(id, current.require(), input.reason());
  }

  @GetMapping("/api/admin/orders/{id}/return")
  public Responses.ReturnDetail adminGet(@PathVariable Long id) {
    return returns.get(id, current.require(), true);
  }

  @PutMapping("/api/admin/orders/{id}/return")
  public Responses.ReturnDetail act(@PathVariable Long id,
      @Valid @RequestBody Requests.ReturnAction input) {
    return returns.act(id, current.require(), input.action(), input.note());
  }
}
