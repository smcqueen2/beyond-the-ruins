// Shared by the smith's arms, the sparks, the flash and the anvil.
export const cycle=7
export const strikes=[1,2.25,3.5]

export function sinceStrike(seconds){
  const t=seconds%cycle
  for(let i=strikes.length-1;i>=0;i--)if(t>=strikes[i])return t-strikes[i]
  return t+cycle-strikes.at(-1)
}
