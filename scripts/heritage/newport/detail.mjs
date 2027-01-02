// Start from coarse capability hints. Actual frame delivery, including during
// free flight, decides whether we can afford another layer. Never identify a GPU.
export function detail({mobile,cores=4,memory,limit}) {
  const small = memory<=2 || cores<=2 || limit<4096
  const ceiling = small ? 1 : 2
  let tier = small ? 0 : mobile || memory<=4 || cores<=4 ? 1 : 2
  let warm = 12, slow = 0, fast = 0, elapsed = 0, retry = 4, promoted = false
  function sample(dt,moving=false) {
    // Ignore tab switches and initial shader warm-up. A burst of slow
    // frames can shed work, but restoring it takes sustained headroom.
    if (!(dt>0)) {
      slow = fast = elapsed = 0
      return tier
    }
    if (warm) { warm--; return tier }
    slow = Math.max(0,slow+(dt>.08 ? 2 : dt>.041 ? 1 : -2))
    // The smaller travel buffer is not evidence of headroom at rest.
    // Keep promotions (including extra portrait loads) out of the journey.
    fast = moving ? 0 : Math.max(0,fast+(dt<.024 ? 1 : -4))
    elapsed += Math.min(dt,.12)
    if (tier>0 && slow>=16) {
      if (promoted && elapsed<3) retry = Math.min(60,retry*2)
      promoted = false
      tier--
    } else if (tier<ceiling && elapsed>=retry && fast>=150) {
      promoted = true
      tier++
    } else return tier
    slow = fast = elapsed = 0
    warm = 8
    return tier
  }
  return {sample,pixels(moving) {
    const budgets = mobile
      ? (moving ? [280000,410000,650000] : [620000,1150000,1650000])
      : (moving ? [480000,920000,1700000] : [1150000,2200000,3500000])
    return budgets[tier]
  }}
}
