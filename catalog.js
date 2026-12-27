export const collection = [
  { id: 'obsidian', color: 'Obsidian Black', tone: '#252524' },
  { id: 'ivory', color: 'Ivory Cream', tone: '#e5dbca' },
  { id: 'forest', color: 'Forest Green', tone: '#294034' },
  { id: 'stone', color: 'Stone Grey', tone: '#898b87' },
  { id: 'burgundy', color: 'Burgundy', tone: '#65363c' }
].map((item) => ({ ...item, name: 'Hoodie oversized', unitCents: 8900 }));

export const sizes = ['XS', 'S', 'M', 'L', 'XL'];
export const views = { front: 'Frente', back: 'Costas', side: 'Vista a três quartos', macro: 'Detalhe do tecido e da costura' };

export const imagePath = (product, view = 'front') => './assets/' + product.id + '-' + view + '.webp';
export const money = (cents) => new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' }).format(cents / 100);
