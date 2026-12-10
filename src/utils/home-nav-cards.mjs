const palette = ['purple', 'yellow', 'blue', 'magenta'];

// Otibeguni nav rule: shift the starting colour one place on each new pass.
export function getHomeNavCardColor(index) {
  const cycle = Math.floor(index / palette.length);
  return palette[(index + cycle) % palette.length];
}
