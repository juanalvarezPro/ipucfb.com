import assert from "node:assert/strict";
import test from "node:test";
import { arrivalFor, completesStreak, findOpenEvent } from "../src/lib/stamina/rules.ts";

const at = (h) => new Date(`2027-01-15T${h}:00-05:00`);
const culto = { id: "a", startsAt: at("19:00"), endsAt: at("21:00") };

test("el evento abre una hora antes y cierra al terminar", () => {
  assert.equal(findOpenEvent([culto], at("17:59")), null);
  assert.equal(findOpenEvent([culto], at("18:00"))?.id, "a");
  assert.equal(findOpenEvent([culto], at("21:00"))?.id, "a");
  assert.equal(findOpenEvent([culto], at("21:01")), null);
});

test("con dos eventos abiertos gana el que empieza más cerca", () => {
  const camp = { id: "camp", startsAt: at("08:00"), endsAt: at("23:00") };
  assert.equal(findOpenEvent([camp, culto], at("18:50"))?.id, "a");
});

test("clasifica la hora de llegada", () => {
  assert.equal(arrivalFor(culto.startsAt, at("18:30")), "EARLY");
  assert.equal(arrivalFor(culto.startsAt, at("18:31")), "ON_TIME");
  assert.equal(arrivalFor(culto.startsAt, at("19:15")), "ON_TIME");
  assert.equal(arrivalFor(culto.startsAt, at("19:16")), "LATE");
});

test("la racha se paga cada 4 cultos seguidos y no se repite", () => {
  const si = { attended: true, streakPaid: false };
  const no = { attended: false, streakPaid: false };
  const pagada = { attended: true, streakPaid: true };
  assert.equal(completesStreak([si, si, si]), false);
  assert.equal(completesStreak([si, si, si, si]), true);
  assert.equal(completesStreak([si, si, no, si, si]), false);
  assert.equal(completesStreak([si, pagada, si, si, si]), false);
  assert.equal(completesStreak([si, si, si, si, pagada]), true);
});
