/** Guards the list that separates applied migrations from proposed ones. */
import { describe, expect, it } from "vitest";
import applied from "../applied-migrations.json";
import { allMigrations, migrationFiles, SCHEMA } from "./schema";

describe("migration list", () => {
  it("treats applied migrations as the oldest files, so changes only move forward", () => {
    expect(applied).toEqual(allMigrations().slice(0, applied.length));
  });

  it(`loads the ${SCHEMA} set`, () => {
    expect(migrationFiles()).toEqual(SCHEMA === "applied" ? applied : allMigrations());
  });
});
