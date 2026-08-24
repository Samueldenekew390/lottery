/* ==========================================================================
   የኢትዮጲያ ሎተሪ እጣ - Comprehensive Category Images Manager (All 35 Slots)
   Standalone page: shows every category × every slot (7 × 5 = 35) at once.
   Uses the SAME window.dbService.saveCategoryImage/getCategoryImages calls
   as the existing admin.html image tab, so both stay perfectly in sync.
   ========================================================================== */

document.addEventListener('DOMContentLoaded', async () => {
  const isAuth = await AdminAuth.checkAuthAndRedirect();
  if (isAuth && AdminAuth.isLoggedIn()) {
    await CategoryImagesPage.init();
  }
});

const CategoryImagesPage = {
  categories: [],
  imagesByCat: {},       // { [categoryId]: [ {index, url, active}, ... 5 items ] }
  currentFilter: 'all',
  emptyOnly: false,
  selectedFiles: {},     // { 'catId:idx': File }

  async init() {
    this.bindLogout();
    this.bindEmptyOnlyToggle();
    await this.loadAll();
  },

  bindLogout() {
    const btn = document.getElementById('cig-logout-btn');
    if (btn) {
      btn.addEventListener('click', () => AdminAuth.logout());
    }
  },

  bindEmptyOnlyToggle() {
    const toggle = document.getElementById('cig-empty-only-toggle');
    if (toggle) {
      toggle.addEventListener('change', () => {
        this.emptyOnly = toggle.checked;
        this.render();
      });
    }
  },

  async loadAll() {
    try {
      this.categories = await window.dbService.getCategories();
    } catch (e) {
      console.error('Failed to load categories:', e);
      this.categories = [];
    }

    this.imagesByCat = {};
    for (const cat of this.categories) {
      this.imagesByCat[cat.id] = await this.fetchCategorySlots(cat.id);
    }

    this.renderFilterChips();
    this.render();
  },

  async fetchCategorySlots(catId) {
    let images = [];
    try {
      images = await window.dbService.getCategoryImages(catId);
    } catch (e) {
      console.error('Failed to load images for category', catId, e);
    }
    const slots = [];
    for (let i = 0; i < 5; i++) {
      const existing = images[i] || {};
      slots.push({
        index: i,
        url: existing.url || '',
        active: Boolean(existing.url && existing.url.trim().length > 0)
      });
    }
    return slots;
  },

  async refreshCategory(catId) {
    this.imagesByCat[catId] = await this.fetchCategorySlots(catId);
    this.render();
  },

  renderFilterChips() {
    const container = document.getElementById('cig-filter-chips');
    if (!container) return;

    const chips = ['<span class="cig-filter-chip active" data-cat="all">ሁሉም ምድቦች</span>'];
    this.categories.forEach(cat => {
      chips.push(`<span class="cig-filter-chip" data-cat="${Utils.escapeHTML(cat.id)}">${cat.icon || '🎁'} ${Utils.escapeHTML(cat.name_am)}</span>`);
    });
    container.innerHTML = chips.join('');

    container.querySelectorAll('.cig-filter-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        container.querySelectorAll('.cig-filter-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        this.currentFilter = chip.getAttribute('data-cat');
        this.render();

        if (this.currentFilter !== 'all') {
          const target = document.getElementById(`cig-cat-${this.currentFilter}`);
          if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  },

  updateSummary() {
    let filled = 0;
    let total = 0;
    Object.values(this.imagesByCat).forEach(slots => {
      slots.forEach(s => {
        total++;
        if (s.active) filled++;
      });
    });

    const filledEl = document.getElementById('cig-filled-count');
    const totalEl = document.getElementById('cig-total-count');
    const fillEl = document.getElementById('cig-progress-fill');
    if (filledEl) filledEl.textContent = String(filled);
    if (totalEl) totalEl.textContent = String(total);
    if (fillEl) fillEl.style.width = total > 0 ? `${Math.round((filled / total) * 100)}%` : '0%';
  },

  render() {
    this.updateSummary();

    const container = document.getElementById('cig-categories-container');
    if (!container) return;

    if (this.categories.length === 0) {
      container.innerHTML = '<p style="text-align:center; color:var(--accent-red); padding:2rem;">ምንም ምድቦች አልተገኙም።</p>';
      return;
    }

    const targetCategories = this.currentFilter === 'all'
      ? this.categories
      : this.categories.filter(c => c.id === this.currentFilter);

    container.innerHTML = '';

    targetCategories.forEach(cat => {
      const slots = this.imagesByCat[cat.id] || [];
      const visibleSlots = this.emptyOnly ? slots.filter(s => !s.active) : slots;

      const filledInCat = slots.filter(s => s.active).length;

      const block = document.createElement('div');
      block.className = 'cig-category-block';
      block.id = `cig-cat-${cat.id}`;

      block.innerHTML = `
        <div class="cig-category-header">
          <div style="display:flex; align-items:center; gap:0.6rem;">
            <span style="font-size:1.5rem;">${cat.icon || '🎁'}</span>
            <h3 style="font-size:1.15rem; font-weight:800; color:var(--text); margin:0;">
              ${Utils.escapeHTML(cat.name_am)}
            </h3>
          </div>
          <span class="gold-badge" style="font-size:0.78rem;">${filledInCat} / 5 ምስሎች ተሞልቷል</span>
        </div>
        <div class="cig-slots-grid" data-cat-id="${cat.id}"></div>
      `;

      const grid = block.querySelector('.cig-slots-grid');

      if (visibleSlots.length === 0) {
        grid.innerHTML = `<p style="color:var(--text-muted); font-size:0.85rem; padding:0.5rem;">ሁሉም ምስሎች ተሞልተዋል 🎉</p>`;
      } else {
        visibleSlots.forEach(slot => {
          grid.appendChild(this.buildSlotCard(cat, slot));
        });
      }

      container.appendChild(block);
    });

    if (targetCategories.length === 0) {
      container.innerHTML = '<p style="text-align:center; color:var(--text-muted); padding:2rem;">ለዚህ ማጣሪያ ምንም ምድብ አልተገኘም።</p>';
    }
  },

  buildSlotCard(cat, slot) {
    const key = `${cat.id}:${slot.index}`;
    const card = document.createElement('div');
    card.className = 'cig-slot-card' + (slot.active ? ' has-image' : '');
    card.setAttribute('data-key', key);

    const placeholder = Utils.getPlaceholderSvg(`${cat.name_am} ${slot.index + 1}`, 200, 140);
    const safeUrl = Utils.escapeHTML(slot.url || '');

    card.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span style="font-size:0.75rem; font-weight:800; color:var(--primary);">ምስል #${slot.index + 1}</span>
        <span style="font-size:0.7rem; font-weight:700; color:${slot.active ? 'var(--accent-green)' : 'var(--text-muted)'};">
          ${slot.active ? '🟢 ንቁ' : '⚪ ባዶ'}
        </span>
      </div>

      <div class="cig-slot-thumb">
        <img class="cig-slot-img" src="${safeUrl || placeholder}" alt="${Utils.escapeHTML(cat.name_am)} ${slot.index + 1}" />
      </div>

      <div style="font-size:0.68rem; color:var(--text-dim); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-family:monospace;">
        ${safeUrl || 'ባዶ'}
      </div>

      <div class="cig-inline-btn-row">
        <button type="button" class="btn-primary cig-toggle-edit-btn" style="padding:0.4rem; font-size:0.75rem; justify-content:center;">🖊️ ቀይር</button>
        <button type="button" class="btn-secondary cig-clear-btn" style="padding:0.4rem; font-size:0.75rem; justify-content:center; color:var(--accent-red); border-color:var(--accent-red);" ${slot.active ? '' : 'disabled'}>🗑️ ባዶ አድርግ</button>
      </div>

      <div class="cig-slot-edit-panel">
        <input type="file" class="form-control cig-file-input" accept=".jpg,.jpeg,.png,.webp" />
        <button type="button" class="btn-primary cig-upload-btn" style="padding:0.5rem; font-size:0.78rem; justify-content:center;">⬆️ ፋይል ስቀል</button>

        <div style="text-align:center; font-size:0.72rem; color:var(--text-dim);">ወይም</div>

        <input type="url" class="form-control cig-url-input" placeholder="https://i.ibb.co/xxxxx/image.jpg" value="${safeUrl}" />
        <button type="button" class="btn-secondary cig-save-url-btn" style="padding:0.5rem; font-size:0.78rem; justify-content:center;">💾 ሊንክ አስቀምጥ</button>

        <div class="cig-mini-status"></div>
      </div>
    `;

    this.bindSlotCard(card, cat, slot, placeholder);
    return card;
  },

  bindSlotCard(card, cat, slot, placeholder) {
    const key = `${cat.id}:${slot.index}`;
    const imgEl = card.querySelector('.cig-slot-img');
    if (imgEl) {
      imgEl.addEventListener('error', () => {
        imgEl.onerror = null;
        imgEl.src = placeholder;
      });
    }
    const panel = card.querySelector('.cig-slot-edit-panel');
    const toggleBtn = card.querySelector('.cig-toggle-edit-btn');
    const clearBtn = card.querySelector('.cig-clear-btn');
    const fileInput = card.querySelector('.cig-file-input');
    const uploadBtn = card.querySelector('.cig-upload-btn');
    const urlInput = card.querySelector('.cig-url-input');
    const saveUrlBtn = card.querySelector('.cig-save-url-btn');
    const statusEl = card.querySelector('.cig-mini-status');

    toggleBtn.addEventListener('click', () => {
      panel.classList.toggle('open');
      card.classList.toggle('editing', panel.classList.contains('open'));
    });

    fileInput.addEventListener('change', () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) {
        delete this.selectedFiles[key];
        return;
      }
      const validation = window.ImageUploadService.validateImageFile(file, 15);
      if (!validation.valid) {
        Utils.showToast(validation.message, 'warning');
        fileInput.value = '';
        delete this.selectedFiles[key];
        return;
      }
      this.selectedFiles[key] = file;
      statusEl.textContent = `✨ ${file.name} ተመርጧል`;
    });

    uploadBtn.addEventListener('click', async () => {
      const file = this.selectedFiles[key];
      if (!file) {
        Utils.showToast('እባክዎ መጀመሪያ ፋይል ይምረጡ', 'warning');
        return;
      }
      uploadBtn.disabled = true;
      uploadBtn.textContent = '⏳ በመስቀል ላይ...';
      statusEl.textContent = '⏳ ወደ ImageBB በመጫን ላይ ነው...';
      try {
        const res = await window.ImageUploadService.uploadToImageBB(file);
        if (res && res.success && res.url) {
          await window.dbService.saveCategoryImage(cat.id, slot.index, res.url);
          Utils.showToast(`${cat.name_am} — ምስል #${slot.index + 1} ተቀይሯል! ✅`, 'success');
          delete this.selectedFiles[key];
          await this.refreshCategory(cat.id);
        } else {
          throw new Error('ImageBB ምስሉን አልመለሰም');
        }
      } catch (err) {
        console.error('Category image upload error:', err);
        statusEl.textContent = '❌ ስህተት ተፈጥሯል';
        Utils.showToast('ምስሉን መስቀል አልተቻለም', 'error');
      } finally {
        uploadBtn.disabled = false;
        uploadBtn.textContent = '⬆️ ፋይል ስቀል';
      }
    });

    saveUrlBtn.addEventListener('click', async () => {
      const url = (urlInput.value || '').trim();
      if (!url) {
        Utils.showToast('እባክዎ ትክክለኛ ሊንክ ያስገቡ', 'warning');
        return;
      }
      saveUrlBtn.disabled = true;
      try {
        await window.dbService.saveCategoryImage(cat.id, slot.index, url);
        Utils.showToast(`${cat.name_am} — ምስል #${slot.index + 1} ተቀይሯል! ✅`, 'success');
        await this.refreshCategory(cat.id);
      } catch (err) {
        console.error('Category image URL save error:', err);
        Utils.showToast('ማስቀመጥ አልተቻለም', 'error');
      } finally {
        saveUrlBtn.disabled = false;
      }
    });

    clearBtn.addEventListener('click', async () => {
      if (clearBtn.disabled) return;
      const confirmed = confirm(`${cat.name_am} — ምስል #${slot.index + 1} ን ባዶ ማድረግ ይፈልጋሉ?`);
      if (!confirmed) return;
      try {
        await window.dbService.deleteCategoryImage(cat.id, slot.index);
        Utils.showToast(`ምስል #${slot.index + 1} ባዶ ተደርጓል 🗑️`, 'info');
        await this.refreshCategory(cat.id);
      } catch (err) {
        console.error('Category image clear error:', err);
        Utils.showToast('ባዶ ማድረግ አልተቻለም', 'error');
      }
    });
  }
};
