/* Pure lesson decisions, also used by the offline Node tests. */
const PracticeEngine = (() => {
  const profiles = {
    literature: {
      title: '文学', setting: '图书馆', noun: '摘录',
      objects: ['桌上便签', '私人书柜', '联网馆藏'],
      intro: '离开阅览桌，便签就会被清走。把摘录锁进自己的书柜，下次来还能找到。想在另一家分馆接着读，就要让图书馆按账号保管。',
      question: '在同一台电脑上刷新页面，想找回刚才的摘录。最简单的做法是什么？',
    },
    design: {
      title: '设计', setting: '设计工作室', noun: '草图',
      objects: ['白板速写', '本机画稿', '云端画板'],
      intro: '上完课，白板上的线稿会被擦掉。画稿存在这台电脑里，明天可以接着画。要换一台设备继续，就把画稿同步到账号下的云端画板。',
      question: '设计师想在同一浏览器刷新后找回草图，不需要登录。应该先存在哪里？',
    },
    business: {
      title: '商科', setting: '连锁书店', noun: '订单',
      objects: ['临时清单', '单店账本', '总部系统'],
      intro: '交班时，柜台的临时清单会被收走。本店账本可以留到明天。顾客想跨店查询订单，需要各门店把数据同步给总部。',
      question: '收银机刷新后，要在原浏览器找回未结算的订单草稿。只在这台机器用，选哪种方案最简单？',
    },
  };
  const storage = ['页面内存', '浏览器本地存储', '账号与云端服务'];
  const initial = () => ({
    profile: 'literature', depth: 'intro', quiz: [], lastAnswer: {}, transfer: [],
    strategy: 'memory', last: null, pending: false, trials: [], lost: false, kept: false,
  });
  const validCard = c => c && typeof c.ticket === 'string' &&
    ['book','quote'].every(k => typeof c[k] === 'string' && c[k].trim() && c[k].length <= 200);
  const answers = list => Array.isArray(list) && list.every(i => [0,1,2].includes(i));
  function restore(s) {
    if (!s || !Object.hasOwn(profiles,s.profile) || !['intro','advanced'].includes(s.depth) ||
      !answers(s.quiz) || !answers(s.transfer) || !['memory','local'].includes(s.strategy) ||
      !Array.isArray(s.trials) || !s.trials.every(x => ['lost','kept','miss'].includes(x)) ||
      (s.last && (typeof s.last.ticket !== 'string' || !['memory','local'].includes(s.last.kind)))) return initial();
    const data = { ...initial(), ...s };
    if (!data.lastAnswer || typeof data.lastAnswer !== 'object') data.lastAnswer = {};
    return data;
  }
  function card(book, quote, ticket) {
    const c = { book: book.trim(), quote: quote.trim(), ticket };
    if (!validCard(c)) throw Error('请补全书名和摘录，每项最多 200 字。');
    return c;
  }
  // Only compare the exact save being checked. An older card must never pass a fresh trial.
  function verify(s, restoredCard) {
    if (!s.pending || !s.last) return null;
    const result = s.last.kind === 'memory' ? 'lost' :
      validCard(restoredCard) && restoredCard.ticket === s.last.ticket ? 'kept' : 'miss';
    s.trials.push(result);
    if (result !== 'miss') s[result] = true;
    s.pending = false;
    s.last = null;
    return result;
  }
  function evidence(s) {
    return [
      ['理解存储边界', s.quiz.includes(1), '选出同一浏览器刷新后可恢复的方案', 'learn'],
      ['发现数据丢失', s.lost, '仅在页面保存一次，再刷新观察结果', 'work'],
      ['修复并复测', s.kept, '写入本地，刷新后核对本次保存标识', 'work'],
      ['迁移到新需求', s.transfer.includes(2), '为跨设备继续阅读选择合适的方案', 'report'],
    ];
  }
  return { profiles, storage, initial, validCard, restore, card, verify, evidence };
})();
if (typeof module !== 'undefined') module.exports = PracticeEngine;
