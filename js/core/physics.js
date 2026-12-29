// Rapier 剛體物理（需要時才載入）
import { T } from './kit.js';
let R;
export async function physics(g = -9.81) {
  if (!R) { R = (await import('../../vendor/rapier.js')).default; await R.init(); }
  const w = new R.World({ x: 0, y: g, z: 0 }), list = []; let acc = 0; const o = new T.Object3D();
  return {
    R, w, list,
    fixed(hx, hy, hz, p, q) { const d = R.RigidBodyDesc.fixed().setTranslation(...p); if (q) d.setRotation(q); const b = w.createRigidBody(d); w.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setFriction(.8), b); return b; },
    // 掛到網格或 InstancedMesh 的第 i 個實例
    body(mesh, shape, { p, r = [0, 0, 0], density = 1, friction = .7, rest = .1, i = -1, sleep = false, lin = 0, ang = .1 } = {}) {
      const q = new T.Quaternion().setFromEuler(new T.Euler(...r)); const d = R.RigidBodyDesc.dynamic().setTranslation(...p).setRotation(q).setLinearDamping(lin).setAngularDamping(ang); const b = w.createRigidBody(d);
      const c = shape[0] === 'box' ? R.ColliderDesc.cuboid(shape[1], shape[2], shape[3]) : shape[0] === 'cyl' ? R.ColliderDesc.cylinder(shape[1], shape[2]) : R.ColliderDesc.ball(shape[1]); w.createCollider(c.setDensity(density).setFriction(friction).setRestitution(rest), b);
      if (sleep) b.sleep(); const e = { b, mesh, i, p0: p, q0: q }; list.push(e); sync(e); return e;
    },
    reset() { for (const e of list) { e.b.setTranslation({ x: e.p0[0], y: e.p0[1], z: e.p0[2] }, false); e.b.setRotation(e.q0, false); e.b.setLinvel({ x: 0, y: 0, z: 0 }, false); e.b.setAngvel({ x: 0, y: 0, z: 0 }, false); e.b.sleep(); sync(e); } },
    step(dt) { acc = Math.min(acc + dt, .06); let n = 0; while (acc > 1 / 60 && n++ < 3) { w.step(); acc -= 1 / 60; } const im = new Set(); for (const e of list) if (!e.b.isSleeping()) { sync(e); if (e.i >= 0) im.add(e.mesh); } im.forEach(m => { m.instanceMatrix.needsUpdate = true; }); },
  };
  function sync(e) { const t = e.b.translation(), q = e.b.rotation(); if (e.i < 0) { e.mesh.position.set(t.x, t.y, t.z); e.mesh.quaternion.set(q.x, q.y, q.z, q.w); } else { o.position.set(t.x, t.y, t.z); o.quaternion.set(q.x, q.y, q.z, q.w); o.updateMatrix(); e.mesh.setMatrixAt(e.i, o.matrix); e.mesh.instanceMatrix.needsUpdate = true; } }
}
