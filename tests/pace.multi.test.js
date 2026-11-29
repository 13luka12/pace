const { t, done } = require('./h');
const { device, boot } = require('./dom');
(async () => {
  const dev = device();
  const A = await boot(dev);
  A.click('[data-act="open-program"][data-id="pace-1"]'); A.click('[data-act="start-run"]'); await A.settle();
  const B = await boot(dev);
  async function session(api) {
    api.click('[data-act="nav"][data-v="home"]'); api.click('[data-act="start-session"]'); api.click('[data-act="ci-start"]'); await api.settle(20);
    api.type('#in-w', '3'); api.type('#in-r', '12'); api.click('[data-act="log"]');
    api.click('[data-act="finish"]'); if (api.state().active) api.click('[data-act="finish"]'); await api.settle(80);
  }
  await session(A); await session(B);
  t('second copy merged instead of overwriting', B.state().sessions.length === 2, B.state().sessions.length);
  const C = await boot(dev);
  t('fresh launch sees both', C.state().sessions.length === 2);
  t('no errors', [A, B, C].every(x => x.errors.length === 0));
  done('pace multi-instance');
})().catch(e => { console.error('CRASH', e); process.exit(1); });
