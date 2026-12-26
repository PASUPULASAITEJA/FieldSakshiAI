import test from 'node:test';
import assert from 'node:assert/strict';
import { seed, actors, advance, allowed } from './src/model.js';
test('review and correction', () => {
    let t = seed(0).tasks[0];
    for (let i = 0; i < 15; i++) {
        t = advance(t,actors[i],i===1?{transcript:'Length thirty feet undi, width twenty feet undi.'}:{});
        if (i === 4)
            assert.equal(t.area, 600);
        if (i === 6)
            assert.equal(t.area, 540);
    }
    assert.equal(t.width, 20);
    assert.equal(t.i, 15);
});
test('role limits', () => { assert(!allowed(0, 'User Management')); assert(allowed(4, 'User Management')); assert.throws(() => advance(seed(0).tasks[0], 2)); });
