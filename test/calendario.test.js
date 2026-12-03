const test = require("node:test");
const assert = require("node:assert");
process.env.OWNER_BIRTHDAY = "14/05/2000"; // data de teste
const cal = require("../src/estacoes/calendario");

const at = (y, m, d) => ({ y, m, d });

test("Páscoa", () => {
    assert.deepStrictEqual(cal.easter(2026), { m: 4, d: 5 });
    assert.deepStrictEqual(cal.easter(2027), { m: 3, d: 28 });
    assert.deepStrictEqual(cal.easter(2028), { m: 4, d: 16 });
});

test("estações", () => {
    assert.strictEqual(cal.estacao(at(2026, 12, 3)), "natal");
    assert.strictEqual(cal.estacao(at(2027, 1, 6)), "natal");
    assert.strictEqual(cal.estacao(at(2027, 1, 7)), "comum");
    assert.strictEqual(cal.estacao(at(2027, 3, 22)), "pascoa"); // 6 dias antes
    assert.strictEqual(cal.estacao(at(2027, 3, 29)), "pascoa"); // segunda depois
    assert.strictEqual(cal.estacao(at(2027, 3, 30)), "comum");
    assert.strictEqual(cal.estacao(at(2027, 5, 11)), "aniversario");
    assert.strictEqual(cal.estacao(at(2027, 5, 15)), "aniversario");
    assert.strictEqual(cal.estacao(at(2027, 5, 16)), "comum");
    assert.strictEqual(cal.estacao(at(2027, 6, 24)), "junina");
    assert.strictEqual(cal.estacao(at(2027, 10, 31)), "halloween");
    assert.strictEqual(cal.estacao(at(2027, 11, 2)), "comum");
});

test("períodos e temporada", () => {
    assert.strictEqual(cal.periodo(9), "dia");
    assert.strictEqual(cal.periodo(17), "tarde");
    assert.strictEqual(cal.periodo(23), "noite");
    assert.strictEqual(cal.periodo(3), "noite");
    assert.strictEqual(cal.temporada("natal", at(2027, 1, 3)), 2026);
});

test("próxima data especial", () => {
    assert.deepStrictEqual(cal.proxima(at(2027, 1, 10)), { id: "pascoa", dias: 71 });
    assert.strictEqual(cal.proxima(at(2026, 12, 3)).id, "pascoa"); // no Natal, a próxima não é o próprio Natal
});
