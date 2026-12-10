export function newOrderNumber() {
  const values = crypto.getRandomValues(new Uint16Array(3));
  const groups = Array.from(values, value => (value % 10000).toString().padStart(4, '0'));
  return 'JOP-' + groups.join('-');
}

export function displayOrderNumber(id: string) {
  if (!/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(id)) return id;
  // Preserve every bit of historical IDs so the reference stays unique.
  const reference = BigInt('0x' + id.replaceAll('-', '')).toString(36).toUpperCase().padStart(25, '0');
  return 'JOP-H-' + reference.match(/.{5}/g)!.join('-');
}
