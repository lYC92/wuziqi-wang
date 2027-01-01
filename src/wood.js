// Seeded bands of irregular growth rings with fine pores and an occasional curl.
export function wood() {
  const c = document.createElement('canvas');
  c.width = c.height = 980;
  const ctx = c.getContext('2d'),
    img = ctx.createImageData(c.width, c.height);
  let seed = 1249,
    k = 0;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const bands = Array.from({ length: 1800 }, () => rand() * 2 - 1);
  const grain = (p) => {
    let i = Math.floor(p);
    return bands[i] + (bands[i + 1] - bands[i]) * (p - i);
  };
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      const p =
        180 +
        x +
        7 * Math.sin(y * 0.006 + x * 0.005) +
        3 * Math.sin(y * 0.021 + x * 0.035) +
        1.4 * Math.sin(y * 0.035 - x * 0.011) +
        3 * Math.sin(x * 0.09 + y * 0.008) +
        rand() * 0.55;
      const v =
        grain(p) * 5 + grain(p * 0.32) * 5 + grain(p * 0.1) * 4 + grain(p * 0.03) * 5 + rand() * 7 - 3;
      img.data[k++] = 238 + v * 0.62;
      img.data[k++] = 182 + v;
      img.data[k++] = 107 + v;
      img.data[k++] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL('image/jpeg', 0.87);
}
