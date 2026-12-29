// Runs inside a locked frame with no access to the app. It waits for one page from the app and shows it.
addEventListener('message', function on(ev) { if (ev.source !== parent || !ev.data || typeof ev.data.page !== 'string') return; removeEventListener('message', on); document.open(); document.write(ev.data.page); document.close(); });
parent.postMessage('pt-frame', '*');
