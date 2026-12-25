/* The address is not in the page. It is put together only when someone presses a button. */
const z = [82, 117, 150, 254, 199, 239, 0, 81, 112, 178, 184, 203, 226, 42, 23, 120, 138, 171, 206, 233, 54], n = z.length, join = () => String.fromCharCode(...z.map((_, i) => z[n - 1 - i] ^ ((i * 37 + 91) % 256)));
const say = document.querySelector('.mail .cap');
document.querySelector('.mail .do').addEventListener('click', async e => {
  const k = e.target.dataset.do; if (!k || !e.isTrusted) return;
  if (k === 'write') { location.href = 'mail' + 'to:' + join(); return; }
  try { await navigator.clipboard.writeText(join()); say.textContent = 'Address copied.'; }
  catch { say.textContent = 'Copying is blocked here. Please type the address by hand.'; }
});
