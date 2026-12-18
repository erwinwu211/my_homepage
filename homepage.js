const byId = id => document.getElementById(id);
const firstNews = 10;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function link(label, url, className) {
  const anchor = element('a', className, label);
  anchor.href = url;
  return anchor;
}

// The bio and news files contain hand-authored HTML links.
function paragraphs(container, entries) {
  for (const entry of entries) {
    const p = element('p');
    p.innerHTML = entry;
    container.append(p);
  }
}

function renderAbout(about) {
  byId('about-title').textContent = about.title;
  byId('about-bio').replaceChildren();
  paragraphs(byId('about-bio'), about.bio);
  byId('about-links').replaceChildren(...about.links.map(item =>
    link(item.label, item.url, item.url.startsWith('https:') ? 'external' : 'email')
  ));
  if (about.background?.length) {
    paragraphs(byId('background'), about.background);
    byId('background').hidden = false;
  }
}

function renderNews(news) {
  const list = byId('news-body');
  const toggle = byId('news-toggle');
  const dates = new Intl.DateTimeFormat('en', {month: 'short', year: 'numeric'});
  news.forEach(({date, content}, index) => {
    const [year, month] = date.split('.');
    const row = element('li');
    const time = element('time', null, dates.format(new Date(year, month - 1)));
    time.dateTime = date.replace('.', '-');
    const body = element('span');
    body.innerHTML = content;
    row.hidden = index >= firstNews;
    row.append(time, body);
    list.append(row);
  });
  toggle.hidden = news.length <= firstNews;
  toggle.addEventListener('click', () => {
    const expand = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(expand));
    toggle.textContent = expand ? 'Show less' : 'All news';
    for (const row of [...list.children].slice(firstNews)) row.hidden = !expand;
  });
}

const preview = byId('preview');
preview.addEventListener('click', event => {
  if (event.target === preview) preview.close();
});

function thumbnail(pub) {
  const button = element('button', 'thumbnail');
  button.type = 'button';
  button.setAttribute('aria-label', 'Enlarge image for ' + pub.title);
  button.setAttribute('aria-haspopup', 'dialog');
  const image = element('img');
  image.loading = 'lazy';
  image.alt = '';
  image.src = pub.image;
  button.append(image);
  button.addEventListener('click', () => {
    const enlarged = preview.querySelector('img');
    enlarged.alt = pub.summary || pub.title;
    enlarged.src = pub.image;
    preview.showModal();
  });
  return button;
}

function byline(pub) {
  const authors = element('p', 'authors');
  pub.authors.forEach((author, index) => {
    const entry = element('span');
    const name = author.is_me ? element('strong', null, author.name)
      : author.url && author.url !== '#' ? link(author.name, author.url)
      : element('span', null, author.name);
    entry.append(name);
    if (pub.affiliations?.length > 1 && author.affiliations?.length) {
      entry.append(element('sup', null, author.affiliations.join(',')));
    }
    if (index < pub.authors.length - 1) entry.append(',');
    if (index) authors.append(' ');
    authors.append(entry);
  });
  return authors;
}

function detailsFor(pub) {
  const details = element('details', 'paper-info');
  details.append(element('summary', null, 'Study details'));
  if (pub.summary) details.append(element('p', null, pub.summary));
  if (pub.affiliations?.length) {
    const affiliations = element('p', 'affiliations');
    pub.affiliations.forEach((name, index) => {
      if (index) affiliations.append(' · ');
      if (pub.affiliations.length > 1) affiliations.append(element('sup', null, String(index + 1)));
      affiliations.append(name);
    });
    details.append(affiliations);
  }
  return details;
}

function renderResearch(publications) {
  const container = byId('publications-body');
  const resources = {project: 'Project', paper: 'Paper', code: 'Code', video: 'Video'};
  for (const pub of publications) {
    const article = element('article', pub.summary ? 'study' : '');
    article.id = pub.id;
    const info = element('div', 'publication');
    const venue = element('p', 'venue', pub.venue + ' ' + pub.year);
    if (pub.award) venue.append(element('span', 'award', pub.award));
    info.append(venue, element('h3', null, pub.title), byline(pub));
    if (pub.summary || pub.affiliations) info.append(detailsFor(pub));
    const links = element('div', 'resources');
    for (const [key, label] of Object.entries(resources)) {
      if (pub.links?.[key]) links.append(link(label, pub.links[key], 'external'));
    }
    if (links.childElementCount) info.append(links);
    article.append(thumbnail(pub), info);
    container.append(article);
  }
}

async function loadData(file, render, fallback) {
  try {
    const response = await fetch('data/' + file + '.json?v=20261218');
    if (!response.ok) throw new Error(response.statusText);
    render(await response.json());
  } catch (error) {
    console.error('Could not load ' + file, error);
    if (fallback) byId(fallback).append('Unable to load this section. Please reload the page.');
  }
}

Promise.all([
  loadData('about', renderAbout),
  loadData('news', renderNews, 'news-body'),
  loadData('publications', renderResearch, 'publications-body')
]).then(() => {
  // Restore incoming publication links after the dynamically rendered rows exist.
  const target = byId(location.hash.slice(1));
  if (target) target.scrollIntoView();
});
