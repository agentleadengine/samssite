const token = location.hash.slice(1);
if (/^[\da-f]{64}$/.test(token)) {
  document.querySelector('input[name=code]').value = token;
  document.querySelector('form button').disabled = false;
  document.querySelector('.locale').href += location.hash;
}
