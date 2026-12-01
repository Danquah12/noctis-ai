import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  NOCTIS_OEM_POWERTRAIN_CATALOG,
  NOCTIS_OEM_DTC_CATALOG,
  extractVehicleYmm,
  queryAutomotiveOemDatabase,
  formatAutomotiveOemDbSection,
} from "./noctis-automotive-oem-db.ts";

describe("NOCTIS-OEM-DB-001 Deterministic Automotive OEM Knowledge Database", () => {
  it("contains 10+ OEM powertrain catalogs and 12 canonical OBD-II DTC fault trees", () => {
    assert.ok(NOCTIS_OEM_POWERTRAIN_CATALOG.length >= 10);
    assert.ok(NOCTIS_OEM_DTC_CATALOG.length >= 12);
  });

  it("extracts Year/Make/Model accurately from natural technician queries", () => {
    const ymm = extractVehicleYmm("2021 Ford F-150 3.5L EcoBoost P0016 cold start rattle torque specs");
    assert.equal(ymm.year, "2021");
    assert.equal(ymm.make, "FORD");
    assert.equal(ymm.model, "F-150");
  });

  it("queries SQL-backed OEM database for Ford EcoBoost + P0016 and returns deterministic torque/TSB/DTC records", async () => {
    const res = await queryAutomotiveOemDatabase(
      "2021 Ford F-150 3.5L EcoBoost P0016 cold start rattle and torque specs",
      { fetchNhtsaLive: false },
    );
    assert.ok(res.matchedPowertrains.some((p) => p.recordId === "OEM-FRD-35EB"));
    assert.ok(res.matchedDtcs.some((d) => d.dtcCode === "P0016"));
    assert.equal(res.recordSha256.length, 64);

    const md = formatAutomotiveOemDbSection(res);
    assert.match(md, /OEM-FRD-35EB/);
    assert.match(md, /TSB 21-2119/);
    assert.match(md, /204 Nm \(150 ft-lb\)/);
    assert.match(md, /P0016/);
  });

  it("maps single-cylinder misfire codes P0304 dynamically to the single-cylinder isolation protocol", async () => {
    const res = await queryAutomotiveOemDatabase("BMW B58 M340i P0304 misfire torque specs", {
      fetchNhtsaLive: false,
    });
    assert.ok(res.matchedPowertrains.some((p) => p.recordId === "OEM-BMW-B58"));
    assert.ok(res.matchedDtcs.some((d) => d.dtcCode === "P0304" && /Cylinder 4/.test(d.title)));
  });
});
