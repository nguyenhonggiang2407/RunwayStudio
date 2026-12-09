package vn.runway.store;

import static org.assertj.core.api.Assertions.*;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.*;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import tools.jackson.databind.ObjectMapper;

class PhotographyMigrationTest {
  @Test
  void versionSevenChangesOnlyRecognizedPresentationFieldsAndPreservesAllBusinessTables() throws Exception {
    var ds = new DriverManagerDataSource("jdbc:h2:mem:photo-upgrade-" + UUID.randomUUID() + ";MODE=MySQL;DB_CLOSE_DELAY=-1", "sa", "");
    Flyway.configure().dataSource(ds).locations("classpath:db/migration/h2").target("6").load().migrate();
    var jdbc = new JdbcTemplate(ds);
    var json = new ObjectMapper();
    var manifest = json.readTree(Files.readString(Path.of("ORIGINAL_ASSETS_MANIFEST.json")));
    var mappings = manifest.path("product_mappings");
    var oldImages = new HashMap<Long,String>();
    for (var p : mappings) oldImages.put(p.path("id").asLong(),p.path("current").asText());
    var customId = mappings.get(0).path("id").asLong();
    var tables = new LinkedHashSet<String>();
    for (int version=1; version<=6; version++) {
      final int v=version;
      try (var files=Files.list(Path.of("src/main/resources/db/migration/h2"))) {
        var file=files.filter(p->p.getFileName().toString().startsWith("V"+v+"__")).findFirst().orElseThrow();
        var matcher=java.util.regex.Pattern.compile("CREATE TABLE\\s+([a-z_]+)",java.util.regex.Pattern.CASE_INSENSITIVE).matcher(Files.readString(file));
        while(matcher.find()) tables.add(matcher.group(1));
      }
    }
    var catalog=json.readTree(Files.readString(Path.of("src/main/resources/catalog-seed.json")));
    long firstVariant=catalog.get(0).path("variants").get(0).path("id").asLong();
    for(var p:catalog) {
      long id=p.path("id").asLong();
      String image=id==customId?"/custom/already-reviewed.jpg":oldImages.getOrDefault(id,p.path("image").asText());
      jdbc.update("INSERT INTO products VALUES(?,?,?,?,?,?,true)",id,p.path("slug").asText(),p.path("name").asText(),p.path("category").asText(),p.path("description").asText(),image);
      for(var variant:p.path("variants")) jdbc.update("INSERT INTO variants VALUES(?,?,?,?,?,?)",variant.path("id").asLong(),id,variant.path("size").asText(),variant.path("price").asLong(),variant.path("stock").asInt(),3L);
    }
    jdbc.update("INSERT INTO accounts(id,email,name,password,role) VALUES(1,'preserved@example.invalid','Preserved owner','not-a-login-hash','CUSTOMER')");
    jdbc.update("INSERT INTO shop_orders(id,account_id,request_key,recipient,phone,address,status,subtotal,shipping,total,created_at) VALUES(1,1,'preserved-key','Preserved owner','0900000000','12 Fixture Street','PLACED',123000,30000,153000,CURRENT_TIMESTAMP)");
    jdbc.update("INSERT INTO order_lines(order_id,variant_id,product_name,size,image,quantity,unit_price) VALUES(1,?,'Original snapshot','M','/media/owned/daily-sweat.svg',1,123000)",firstVariant);
    long sceneId=400,hotspotId=500;
    for(var s:manifest.path("scene_mappings")) {
      jdbc.update("INSERT INTO scenes VALUES(?,?,?,?,?,'PUBLISHED',CURRENT_TIMESTAMP,4,CURRENT_TIMESTAMP)",++sceneId,s.path("slug").asText(),s.path("slug").asText(),s.path("current").asText(),"Preserved legacy alt");
      for(var h:s.path("hotspots")) jdbc.update("INSERT INTO scene_hotspots VALUES(?,?,?,?,?,?)",++hotspotId,sceneId,h.path("productId").asLong(),h.path("x").asDouble(),h.path("currentY").asDouble(),"Preserved label");
    }
    jdbc.update("INSERT INTO scenes VALUES(499,'Custom','custom-scene','/custom/scene.jpg','Custom alt','DRAFT',NULL,7,CURRENT_TIMESTAMP)");
    var before=snapshot(jdbc,tables);
    var flyway=Flyway.configure().dataSource(ds).locations("classpath:db/migration/h2").load();
    assertThat(flyway.migrate().migrationsExecuted).isEqualTo(1);
    flyway.validate();
    assertThat(snapshot(jdbc,tables)).isEqualTo(before);
    assertThat(jdbc.queryForObject("SELECT image FROM products WHERE id=?",String.class,customId)).isEqualTo("/custom/already-reviewed.jpg");
    assertThat(jdbc.queryForObject("SELECT cover_image FROM scenes WHERE id=499",String.class)).isEqualTo("/custom/scene.jpg");
    for(var p:mappings) if(p.path("id").asLong()!=customId)assertThat(jdbc.queryForObject("SELECT image FROM products WHERE id=?",String.class,p.path("id").asLong())).isEqualTo(p.path("original").asText());
    for(var s:manifest.path("scene_mappings")){
      assertThat(jdbc.queryForObject("SELECT cover_image FROM scenes WHERE slug=?",String.class,s.path("slug").asText())).isEqualTo(s.path("original").asText());
      assertThat(jdbc.queryForObject("SELECT alt_text FROM scenes WHERE slug=?",String.class,s.path("slug").asText())).isEqualTo("Preserved legacy alt");
      for(var h:s.path("hotspots"))assertThat(jdbc.queryForObject("SELECT h.y_percent FROM scene_hotspots h JOIN scenes s ON h.scene_id=s.id WHERE s.slug=? AND h.product_id=?",Double.class,s.path("slug").asText(),h.path("productId").asLong())).isEqualTo(h.path("originalY").asDouble());
    }
    assertThat(flyway.migrate().migrationsExecuted).isZero();
    assertThat(jdbc.queryForObject("SELECT image FROM order_lines",String.class)).isEqualTo("/media/owned/daily-sweat.svg");
  }

  private Map<String,List<Map<String,Object>>> snapshot(JdbcTemplate jdbc,Set<String> tables) {
    var result=new LinkedHashMap<String,List<Map<String,Object>>>();
    for(String table:tables) {
      var rows=jdbc.queryForList("SELECT * FROM "+table+" ORDER BY 1");
      for(var row:rows) for(String column:switch(table){case "products"->List.of("IMAGE");case "scenes"->List.of("COVER_IMAGE","ALT_TEXT");case "scene_hotspots"->List.of("Y_PERCENT");default->List.<String>of();}) row.remove(column);
      result.put(table,rows);
    }
    result.put("flyway-through-v6",jdbc.queryForList("SELECT * FROM \"flyway_schema_history\" WHERE \"installed_rank\"<=6 ORDER BY 1"));
    return result;
  }
}
