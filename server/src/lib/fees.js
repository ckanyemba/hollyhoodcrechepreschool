const monthKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

// What a learner still owes for this month and the previous 3, starting from the month they enrolled.
// Shared by the admin analytics and the parent portal so both show the same figure.
function owingFor(learner, paidByPeriod = {}, now = new Date()) {
  let owing = 0;
  const months = [];
  for (let back = 3; back >= 0; back--) {
    const m = new Date(now.getFullYear(), now.getMonth() - back, 1);
    const end = new Date(m.getFullYear(), m.getMonth() + 1, 0, 23, 59, 59, 999);
    if (!learner.enrolledOn || new Date(learner.enrolledOn) > end) continue;
    const key = monthKey(m);
    const short = (learner.monthlyFee || 0) - (paidByPeriod[key] || 0);
    if (short > 0) {
      owing += short;
      months.push(key);
    }
  }
  return { owing, months };
}

module.exports = { owingFor };
