/* ==========================================================
   Body Scent — script.js (ใช้ร่วมกันทุกหน้า)
   - product.html : โหลดสินค้า + ปุ่มกรอง mood
   - order.html   : เติมฟอร์มจาก URL + ส่งคำสั่งซื้อ
   - admin.html   : แสดงคำสั่งซื้อจาก Google Sheet (CSV)
   ========================================================== */

var ORDER_ENDPOINT =
  'https://script.google.com/macros/s/AKfycbwXhDfNUaMFbvzpdhEcXyHtY9fBlXjN874Y8RtGBQptZ4Rx7jEy3sGm7FYxU5l1KsTJ4w/exec';

var ORDERS_CSV_URL =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vQJi74nYL5zXEAeqr7kudiGtZnwVgqxn7lS4Vb7EWxzgKysoeIzwPW_Y2Dq8fIwrim3pDMj8NjOc0Lj/pub?gid=0&single=true&output=csv';

var MOODS = [
  { key: 'all', label: 'ทั้งหมด' },
  { key: 'fresh', label: 'Fresh' },
  { key: 'sweet', label: 'Sweet' },
  { key: 'confident', label: 'Confident' },
  { key: 'romance', label: 'Romance' }
];

document.addEventListener('DOMContentLoaded', function () {
  if (document.getElementById('product-list')) initProductPage();
  if (document.getElementById('orderForm')) initOrderPage();
  if (document.querySelector('#ordersTable tbody')) initAdminPage();
});

/* ---------- helpers ---------- */

function formatPrice(n) {
  return Number(n).toLocaleString('th-TH') + ' บาท';
}

/* ==========================================================
   1) หน้า product.html
   ========================================================== */

function initProductPage() {
  var filterBar = document.getElementById('filter-bar');
  var list = document.getElementById('product-list');
  var products = [];

  var param = (new URLSearchParams(window.location.search).get('mood') || '').toLowerCase();
  var currentMood = MOODS.some(function (m) { return m.key === param; }) ? param : 'all';

  function renderFilterBar() {
    if (!filterBar) return;
    filterBar.innerHTML = '';
    MOODS.forEach(function (m) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = m.label;
      btn.dataset.mood = m.key;
      if (m.key === currentMood) btn.classList.add('is-active');
      btn.addEventListener('click', function () {
        currentMood = m.key;
        renderFilterBar();
        renderProducts();
      });
      filterBar.appendChild(btn);
    });
  }

  function buildOrderUrl(p) {
    var itemName = p.size ? p.name + ' ' + p.size : p.name;
    return 'order.html?item=' + encodeURIComponent(itemName) +
           '&price=' + encodeURIComponent(p.price);
  }

  function createCard(p) {
    var card = document.createElement('article');
    card.className = 'card';
    card.dataset.mood = p.mood;

    var media = document.createElement('div');
    media.className = 'card__media';
    var img = document.createElement('img');
    img.src = p.image;
    img.alt = p.name;
    img.loading = 'lazy';
    media.appendChild(img);

    var body = document.createElement('div');
    body.className = 'card__body';

    var title = document.createElement('h3');
    title.className = 'card__title';
    var dot = document.createElement('span');
    dot.className = 'mood-dot';
    title.appendChild(dot);
    title.appendChild(document.createTextNode(p.name));
    body.appendChild(title);

    if (p.size) {
      var meta = document.createElement('p');
      meta.className = 'card__meta';
      meta.textContent = p.size;
      body.appendChild(meta);
    }

    var footer = document.createElement('div');
    footer.className = 'card__footer';
    var price = document.createElement('span');
    price.className = 'price';
    price.textContent = formatPrice(p.price);
    var buy = document.createElement('a');
    buy.className = 'btn btn--accent';
    buy.href = buildOrderUrl(p);
    buy.textContent = 'สั่งซื้อ';
    footer.appendChild(price);
    footer.appendChild(buy);
    body.appendChild(footer);

    card.appendChild(media);
    card.appendChild(body);
    return card;
  }

  function renderProducts() {
    list.innerHTML = '';
    var shown = products.filter(function (p) {
      return currentMood === 'all' || p.mood === currentMood;
    });
    if (shown.length === 0) {
      list.innerHTML = '<p class="text-muted">ไม่พบสินค้าในหมวดนี้</p>';
      return;
    }
    shown.forEach(function (p) { list.appendChild(createCard(p)); });
  }

  renderFilterBar();

  fetch('products.json')
    .then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then(function (data) {
      products = data;
      renderProducts();
    })
    .catch(function (err) {
      console.error(err);
      list.innerHTML = '<p class="text-muted">โหลดข้อมูลสินค้าไม่สำเร็จ กรุณารีเฟรชหน้านี้</p>';
    });
}

/* ==========================================================
   2) หน้า order.html
   ========================================================== */

function initOrderPage() {
  var form = document.getElementById('orderForm');
  var params = new URLSearchParams(window.location.search);

  // เติมค่าจาก URL ลงฟอร์มทันที (ต้องเติมทั้ง items และ total)
  var itemParam = params.get('item');
  var priceParam = params.get('price');
  if (itemParam !== null) document.getElementById('items').value = itemParam;
  if (priceParam !== null) document.getElementById('total').value = priceParam;

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    var payload = {
      customerName: document.getElementById('customerName').value.trim(),
      contact: document.getElementById('contact').value.trim(),
      items: document.getElementById('items').value.trim(),
      total: document.getElementById('total').value.trim(),
      note: document.getElementById('note').value.trim()
    };

    var submitBtn = form.querySelector('[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    fetch(ORDER_ENDPOINT, {
      method: 'POST',
      body: JSON.stringify(payload)
    })
    .then(() => { window.location.href = 'thankyou.html'; })
    .catch(error => {
      console.error(error);
      alert('เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง');
      if (submitBtn) submitBtn.disabled = false;
    });
  });
}

/* ==========================================================
   3) หน้า admin.html
   ========================================================== */

// parse CSV เอง: รองรับ "…" ครอบค่า, "" แทนเครื่องหมายคำพูด, และขึ้นบรรทัดใหม่ในช่อง
function parseCSV(text) {
  var rows = [];
  var row = [];
  var field = '';
  var inQuotes = false;

  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1); // ตัด BOM

  for (var i = 0; i < text.length; i++) {
    var c = text[i];

    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else {
        field += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += c;
    }
  }

  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

function initAdminPage() {
  var tbody = document.querySelector('#ordersTable tbody');

  function showMessage(msg) {
    tbody.innerHTML = '';
    var tr = document.createElement('tr');
    var td = document.createElement('td');
    td.colSpan = 6;
    td.textContent = msg;
    tr.appendChild(td);
    tbody.appendChild(tr);
  }

  showMessage('กำลังโหลดข้อมูล...');

  // ใส่ timestamp กัน cache ของเบราว์เซอร์
  fetch(ORDERS_CSV_URL + '&t=' + Date.now())
    .then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.text();
    })
    .then(function (text) {
      var rows = parseCSV(text);
      rows.shift(); // ตัดแถวหัวตาราง
      rows = rows.filter(function (r) {
        return r.some(function (cell) { return cell.trim() !== ''; });
      });
      rows.reverse(); // รายการล่าสุดขึ้นก่อน

      if (rows.length === 0) {
        showMessage('ยังไม่มีคำสั่งซื้อ');
        return;
      }

      tbody.innerHTML = '';
      rows.forEach(function (r) {
        var tr = document.createElement('tr');
        for (var i = 0; i < 6; i++) {
          var td = document.createElement('td');
          td.textContent = r[i] || '';
          tr.appendChild(td);
        }
        tbody.appendChild(tr);
      });
    })
    .catch(function (err) {
      console.error(err);
      showMessage('โหลดข้อมูลคำสั่งซื้อไม่สำเร็จ กรุณารีเฟรชหน้านี้');
    });
}
