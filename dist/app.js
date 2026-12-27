import { collection, views, imagePath, money } from './catalog.js?v=1';
import { createCart, maxQuantity } from './liveon/cart.js?v=1';
import { mountRack } from './liveon/rack.js?v=1';
import { transitionSound, sound, unlockSound } from './liveon/soundmotion.js?v=1';

const byId = (id) => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const cart = createCart();
const rack = byId('rack');
const railView = byId('rail-view');
const productView = byId('product');
const productImage = byId('product-image');
const bag = byId('bag');
const viewKeys = Object.keys(views);
const sizeButtons = [...byId('sizes').querySelectorAll('button')];
let index = 2;
let view = 'front';
let selectedSize;
let currentAnimation;
let completed = false;

for (const event of ['pointerdown', 'touchend', 'keydown']) {
  window.addEventListener(event, unlockSound, { passive: true, capture: true });
}

function control(text, label, action) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = text;
  if (label) button.setAttribute('aria-label', label);
  button.addEventListener('click', action);
  return button;
}

function announce(text) {
  byId('status').textContent = text;
}

const layers = collection.map((item) => {
  const button = control('', item.color);
  button.className = 'piece';
  const hanger = new Image();
  hanger.className = 'hanger';
  hanger.src = './assets/hanger.svg';
  hanger.alt = '';
  const garment = new Image();
  garment.className = 'garment';
  garment.src = imagePath(item);
  garment.alt = '';
  garment.draggable = false;
  garment.decoding = 'async';
  button.append(hanger, garment);
  byId('pieces').append(button);
  return button;
});

const colors = collection.map((item, position) => {
  const button = control('', item.color, () => {
    if (position === index) return;
    const direction = Math.sign(position - index);
    rail.select(position, false);
    selectedSize = undefined;
    setView(view, direction);
  });
  button.style.setProperty('--tone', item.tone);
  button.title = item.color;
  byId('colors').append(button);
  return button;
});

const rail = mountRack(rack, layers, {
  initial: index,
  reduced,
  onSelect(position, direction) {
    index = position;
    byId('rail-name').textContent = collection[index].color;
    byId('rail-number').textContent = String(index + 1).padStart(2, '0') + ' / 05';
    byId('prev').disabled = index === 0;
    byId('next').disabled = index === collection.length - 1;
    layers.forEach((layer, position) => layer.setAttribute('aria-current', String(position === index)));
    if (direction) {
      transitionSound(direction);
      announce(collection[index].color);
    }
  },
  onOpen: openProduct
});

function setView(next, direction = 0, fromRect) {
  view = next;
  const item = collection[index];
  productImage.src = imagePath(item, view);
  productImage.alt = views[view] + ' · ' + item.color;
  productImage.dataset.view = view;
  byId('product-name').textContent = item.color;
  byId('price').textContent = money(item.unitCents);
  colors.forEach((button, position) => button.setAttribute('aria-pressed', String(position === index)));
  for (const button of byId('view-switch').children) {
    button.setAttribute('aria-pressed', String(button.dataset.view === view));
  }
  renderSizes();
  if (direction) transitionSound(direction);
  if (!reduced.matches && (direction || fromRect)) {
    currentAnimation?.cancel();
    const toRect = productImage.getBoundingClientRect();
    const entry = fromRect && toRect.width ? {
      opacity: .75,
      transform: `translate(${fromRect.left + fromRect.width / 2 - toRect.left - toRect.width / 2}px,${fromRect.top + fromRect.height / 2 - toRect.top - toRect.height / 2}px) scale(${Math.min(1, fromRect.height / toRect.height)})`
    } : { opacity: .12, transform: `translateX(${direction * 20}px) scale(.98)` };
    currentAnimation = productImage.animate([entry, { opacity: 1, transform: 'none' }], {
      duration: fromRect ? 540 : 360,
      easing: 'cubic-bezier(.15,.72,.24,1)'
    });
  }
}

function openProduct() {
  const from = rail.element(index).querySelector('.garment').getBoundingClientRect();
  selectedSize = undefined;
  railView.hidden = true;
  productView.hidden = false;
  byId('colecao').scrollIntoView();
  setView('front', 0, from);
  transitionSound(1);
  byId('product-name').focus({ preventScroll: true });
  for (const key of viewKeys.slice(1)) {
    const image = new Image();
    image.src = imagePath(collection[index], key);
  }
}

function backToRail() {
  productView.hidden = true;
  railView.hidden = false;
  byId('colecao').scrollIntoView();
  rail.select(index, false);
  byId('rail-title').focus({ preventScroll: true });
}

function renderSizes() {
  for (const button of sizeButtons) {
    button.setAttribute('aria-pressed', String(button.textContent === selectedSize));
  }
  const add = byId('add');
  add.disabled = !selectedSize;
  add.textContent = selectedSize ? 'Adicionar ao saco' : 'Seleciona um tamanho';
}

byId('prev').addEventListener('click', () => rail.select(index - 1));
byId('next').addEventListener('click', () => rail.select(index + 1));
byId('open-product').addEventListener('click', openProduct);
byId('back').addEventListener('click', backToRail);
document.querySelector('.nav-collection').addEventListener('click', (event) => {
  if (productView.hidden) return;
  event.preventDefault();
  backToRail();
});
for (const button of byId('view-switch').children) {
  button.addEventListener('click', () => {
    const next = button.dataset.view;
    if (next !== view) setView(next, Math.sign(viewKeys.indexOf(next) - viewKeys.indexOf(view)));
  });
}
sizeButtons.forEach((button) => button.addEventListener('click', () => {
  if (selectedSize === button.textContent) return;
  selectedSize = button.textContent;
  renderSizes();
  sound('touch');
}));
byId('add').addEventListener('click', () => {
  const item = collection[index];
  if (!cart.change(item.id, selectedSize, 1)) {
    announce('Limite de 99 unidades para esta variante.');
    return;
  }
  sound('add');
  renderBag();
  byId('add').textContent = 'Adicionado ao saco';
  announce(item.color + ', tamanho ' + selectedSize + ', adicionado ao saco.');
});

let swipe;
byId('product-visual').addEventListener('pointerdown', (event) => {
  if (event.isPrimary && event.button === 0 && !event.target.closest('button')) swipe = { x: event.clientX, y: event.clientY, id: event.pointerId };
});
window.addEventListener('pointerup', (event) => {
  if (swipe?.id !== event.pointerId) return;
  const dx = event.clientX - swipe.x;
  const dy = event.clientY - swipe.y;
  swipe = undefined;
  if (Math.abs(dx) < 35 || Math.abs(dx) <= Math.abs(dy)) return;
  const direction = -Math.sign(dx);
  const target = (viewKeys.indexOf(view) + direction + viewKeys.length) % viewKeys.length;
  setView(viewKeys[target], direction);
});
window.addEventListener('pointercancel', () => { swipe = undefined; });

function renderBag(focus) {
  const items = cart.items();
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const total = items.reduce((sum, item) => sum + item.subtotal, 0);
  byId('bag-count').textContent = count;
  byId('bag-button').setAttribute('aria-label', `Saco, ${count} ${count === 1 ? 'artigo' : 'artigos'}`);
  byId('bag-checkout').hidden = !count;
  byId('total').textContent = money(total);
  const list = byId('bag-items');
  list.replaceChildren();
  if (!count) {
    const empty = document.createElement('p');
    empty.textContent = 'O teu saco está vazio.';
    list.append(empty);
  }
  let focusTarget;
  for (const item of items) {
    const row = document.createElement('article');
    row.className = 'bag-row';
    const thumbnail = new Image();
    thumbnail.className = 'bag-thumb';
    thumbnail.src = imagePath(item);
    thumbnail.alt = '';
    const detail = document.createElement('div');
    const title = document.createElement('h3');
    title.textContent = item.color + ' · ' + item.size;
    const unit = document.createElement('p');
    unit.textContent = item.name + ' · ' + money(item.unitCents) + ' / un.';
    const stepper = document.createElement('div');
    stepper.className = 'bag-stepper';
    const label = item.color + ', ' + item.size;
    const decrease = control('−', 'Diminuir ' + label, () => adjust(-1));
    const quantity = document.createElement('span');
    quantity.textContent = item.quantity;
    const increase = control('+', 'Aumentar ' + label, () => adjust(1));
    increase.disabled = item.quantity >= maxQuantity;
    const remove = control('Remover', 'Remover ' + label, () => adjust(-item.quantity));
    remove.className = 'remove';
    const subtotal = document.createElement('p');
    subtotal.className = 'bag-math';
    subtotal.textContent = money(item.subtotal);
    stepper.append(decrease, quantity, increase, remove);
    detail.append(title, unit, stepper);
    row.append(thumbnail, detail, subtotal);
    list.append(row);
    if (focus?.key === item.key) focusTarget = focus.delta > 0 && !increase.disabled ? increase : decrease;
    function adjust(delta) {
      if (cart.change(item.id, item.size, delta)) {
        renderBag({ key: item.key, delta });
        sound('touch');
      }
    }
  }
  if (bag.open && focus) (focusTarget || byId('close')).focus();
}

const receipt = window.LiveonReceipt.mount({
  brand: 'GUZZ',
  subtitle: 'Drop 01 · Demonstração',
  demo: true,
  onComplete() {
    completed = true;
    for (const item of cart.items()) cart.change(item.id, item.size, -item.quantity);
    renderBag();
    sound('add');
  },
  onBack() {
    if (completed) byId('bag-button').focus();
    else bag.showModal();
  }
});

byId('bag-button').addEventListener('click', () => {
  renderBag();
  bag.showModal();
});
byId('close').addEventListener('click', () => bag.close());
byId('checkout').addEventListener('click', () => {
  const items = cart.items().map((item) => ({
    ...item, name: item.name + ' · ' + item.color + ' · ' + item.size + ' · ' + money(item.unitCents) + '/un.'
  }));
  completed = false;
  bag.close();
  receipt.open({ items });
});

const cue = byId('liveon-swipe-cue');
new IntersectionObserver(([entry]) => {
  cue.style.visibility = entry.intersectionRatio >= .72 ? 'visible' : 'hidden';
}, { threshold: [.72] }).observe(byId('inicio'));
renderBag();
