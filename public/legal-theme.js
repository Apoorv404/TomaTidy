// Read the appearance setting without starting the app or signing the visitor in.
try {
  const theme = JSON.parse(localStorage.getItem('tomatidy.preferences'))?.theme
  if (theme === 'Light' || theme === 'Dark') document.documentElement.dataset.theme = theme
} catch {
  // The system theme still works when browser storage is unavailable.
}
