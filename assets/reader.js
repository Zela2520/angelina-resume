(() => {
  const panel = document.querySelector('.reader');
  const modal = panel.tagName === 'DIALOG';
  const base = '#latte';
  const categories = ['Интервью', 'Вопрос эксперту', 'Статья'];
  const articles = window.latteArticles;
  const selected = [2,16,6];
  const byId = new Map(articles.map(item => [item.id, item]));
  const addr = id => base + '-' + id;
  const normal = str => str.toLowerCase().replaceAll('ё', 'е').trim();
  panel.innerHTML = `
    <div class="reader-tools">
      <a href="#latte" class="reader-back">‹ Все публикации</a>
      <span class="reader-brand">Latte Beauty</span>
      <button class="reader-close" type="button" aria-label="Закрыть">×</button>
    </div>
    <div class="reader-body" tabindex="-1">
      <div class="library">
        <h2 tabindex="-1">Latte Beauty</h2>
        <p class="library-note">Портфолио Ангелины Халиной · июль — октябрь 2024</p>
        <div class="library-filters" role="group" aria-label="Подборки"></div>
        <input type="search" placeholder="Поиск по заголовку" aria-label="Поиск по заголовку">
        <output aria-live="polite"></output>
        <ol class="library-list"></ol>
      </div>
      <div class="reading" hidden>
        <div class="reading-info"></div>
        <h2 tabindex="-1"></h2>
        <div class="prose"></div>
        <div class="reading-end">
          <span>Latte Beauty · 2024</span>
          <a href="#latte">Все публикации</a>
        </div>
      </div>
    </div>`;
  const el = selector => panel.querySelector(selector);
  const library = el('.library'), story = el('.reading'), scroll = el('.reader-body');
  const back = el('.reader-back'), close = el('.reader-close');
  const input = el('input');
  if (!modal) close.hidden = true;
  let filter = 0, position = 0, previousFocus, lastStory;
  const filters = ['Все', 'Избранное', 'Интервью', 'Вопросы экспертам', 'Статьи'];
  const buttons = filters.map((text, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = text;
    button.onclick = () => { filter = i; update(); };
    el('.library-filters').append(button);
    return button;
  });
  const entries = articles.map(item => {
    const li = document.createElement('li');
    const link = document.createElement('a');
    link.href = addr(item.id);
    link.innerHTML = '<span></span><strong></strong><i aria-hidden="true">›</i>';
    link.querySelector('span').textContent = categories[item.kind] + ' · ' + item.date;
    link.querySelector('strong').textContent = item.title;
    li.append(link);
    el('.library-list').append(li);
    return li;
  });
  function update() {
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', i === filter));
    const query = normal(input.value);
    let count = 0;
    articles.forEach((item, i) => {
      const match = filter === 0 || (filter === 1 && selected.includes(item.id)) || item.kind + 2 === filter;
      entries[i].hidden = !match || !normal(item.title).includes(query);
      if (!entries[i].hidden) count++;
    });
    el('output').textContent = count ? 'Показано ' + count + ' из ' + articles.length : 'Совпадений нет. Измените запрос или выберите другую подборку.';
  }
  input.oninput = update;
  update();
  function illustration(photo) {
    const figure = document.createElement('figure');
    const img = document.createElement('img');
    img.loading = 'lazy';
    img.decoding = 'async';
    img.width = photo.width;
    img.height = photo.height;
    img.alt = photo.alt;
    img.addEventListener('error', () => figure.remove(), {once:true});
    img.src = photo.src;
    figure.append(img);
    if (photo.caption) {
      const caption = document.createElement('figcaption');
      caption.textContent = photo.caption;
      figure.append(caption);
    }
    return figure;
  }
  function openView() {
    const hash = location.hash;
    const item = byId.get(Number(hash.match(/^#latte-(\d+)$/)?.[1]));
    if (modal && hash !== base && !item) {
      if (panel.open) {
        panel.close();
        previousFocus?.focus({preventScroll:true});
      }
      return;
    }
    const entering = modal && !panel.open;
    if (entering) {
      previousFocus = document.activeElement;
      panel.showModal();
    }
    if (!entering && !library.hidden && item) position = scroll.scrollTop;
    library.hidden = Boolean(item);
    story.hidden = !item;
    back.hidden = !item;
    el('.reader-brand').textContent = item ? 'Latte Beauty' : 'Публикации';
    if (item) {
      lastStory = item.id;
      el('.reading h2').textContent = item.title;
      el('.reading-info').textContent = categories[item.kind] + ' · ' + item.date + ' · ' + Math.ceil(item.blocks.reduce((n, [,text])=>n+text.split(/\s+/).length,0)/200) + ' мин чтения';
      const prose = el('.prose');
      prose.replaceChildren();
      let list;
      const photos = window.lattePhotos?.[item.id] || [];
      for (let index = 0; index <= item.blocks.length; index++) {
        for (const photo of photos) {
          if (photo.at === index) {
            prose.append(illustration(photo));
            list = null;
          }
        }
        if (index === item.blocks.length) break;
        const [type, text] = item.blocks[index];
        const isList = type === 'ul' || type === 'ol';
        const part = document.createElement(isList ? 'li' : type === 'heading' ? 'h3' : 'p');
        part.textContent = text;
        if (type === 'question') part.className = 'question';
        if (isList) {
          if (list?.localName !== type) {
            list = document.createElement(type);
            prose.append(list);
          }
          list.append(part);
        } else {
          list = null;
          prose.append(part);
        }
      }
      scroll.scrollTop = 0;
      el('.reading h2').focus({preventScroll:true});
    } else {
      scroll.scrollTop = position;
      const link = el('.library-list a[href="' + addr(lastStory) + '"]');
      const target = link && link.offsetHeight && link.getBoundingClientRect().top >= scroll.getBoundingClientRect().top && link.getBoundingClientRect().bottom <= scroll.getBoundingClientRect().bottom ? link : el('.library h2');
      target.focus({preventScroll:true});
    }
  }
  // One history entry for the collection and one for the open article.
  function navigate(hash) {
    const state = history.state?.latte;
    if (hash === base && state?.depth === 2) {
      history.back();
      return;
    }
    const depth = state && location.hash === base && hash !== base ? 2 : 1;
    const url = new URL(location.href);
    url.hash = hash;
    if (state && depth === 1) history.replaceState({latte:{depth}}, '', url);
    else history.pushState({latte:{depth}}, '', url);
    openView();
  }
  function dismiss() {
    const depth = history.state?.latte?.depth;
    if (depth) history.go(-depth);
    else {
      history.replaceState(null, '', location.href.split('#')[0]);
      openView();
      document.querySelector('.latte')?.scrollIntoView();
    }
  }
  close.onclick = dismiss;
  panel.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
  panel.addEventListener('click', event => {
    if (modal && event.target === panel) {
      const box = panel.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dismiss();
    }
  });
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#latte"]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
    event.preventDefault();
    navigate(link.hash);
  });
  window.addEventListener('hashchange', openView);
  openView();
})();
