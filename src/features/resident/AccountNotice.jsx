// REQ001 AC-06: zgłaszać mogą tylko konta aktywne
export function accountBlockMessage(konto) {
  if (konto.statusKonta === 'ZABLOKOWANE') {
    return 'Twoje konto zostało zablokowane z powodu naruszenia regulaminu. Dodawanie nowych zgłoszeń jest niemożliwe.';
  }
  if (konto.statusKonta !== 'AKTYWNE') {
    return 'Konto oczekuje na aktywację. Aktywuj je, aby dodawać zgłoszenia. Nadal możesz przeglądać publiczną mapę.';
  }
  return null;
}
