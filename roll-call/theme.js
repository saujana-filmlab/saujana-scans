{
  const params = new URLSearchParams(location.search);
  if (params.get('theme') === 'christmas') {
    document.documentElement.dataset.rollCallTheme = 'christmas';
    if (params.get('gift') === '1') document.documentElement.dataset.rollCallGift = 'true';
    document.querySelector('meta[name=theme-color]').content = '#10271f';
  }
}
