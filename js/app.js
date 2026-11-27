// Main Application Controller for Niaomi Draws
// The artist's name, shown and spoken when a picture is finished
const ARTIST_NAME = 'Niaomi';

document.addEventListener('DOMContentLoaded', async () => {
  const canvasFrame = document.getElementById('canvas-frame');
  const canvasStage = document.getElementById('canvas-stage');

  // Compute responsive canvas dimension maintaining standard 4:3 iPad landscape ratio
  const computeCanvasSize = () => {
    const rawW = canvasStage.clientWidth || window.innerWidth - 180;
    const rawH = canvasStage.clientHeight || window.innerHeight - 100;

    const stageW = Math.max(160, rawW - 20);
    const stageH = Math.max(120, rawH - 20);
    const targetAspect = 4 / 3;

    let w = stageW;
    let h = stageW / targetAspect;

    if (h > stageH) {
      h = stageH;
      w = stageH * targetAspect;
    }

    return { width: Math.round(w), height: Math.round(h) };
  };

  const initialSize = computeCanvasSize();
  const engine = new CanvasEngine(canvasFrame, initialSize);
  if (window.fx) window.fx.attach(canvasFrame);
  window.colorEngine = engine; // handy for debugging from the console

  const copyCanvas = (source) => {
    const copy = document.createElement('canvas');
    copy.width = source.width;
    copy.height = source.height;
    copy.getContext('2d').drawImage(source, 0, 0);
    return copy;
  };

  // Resize canvas when viewport changes (iPad / iPhone rotation), keeping the coloring
  window.addEventListener('resize', () => {
    const newSize = computeCanvasSize();
    // Do not resize if same
    if (Math.abs(engine.width - newSize.width) > 10 || Math.abs(engine.height - newSize.height) > 10) {
      const savedDrawing = copyCanvas(engine.drawCanvas);
      const savedLines = currentArtwork.templateId === 'custom-photo' ? copyCanvas(engine.lineCanvas) : null;
      engine.resize(newSize.width, newSize.height);

      const drawFitted = (ctx, img) => ctx.drawImage(img, 0, 0, engine.width, engine.height);
      drawFitted(engine.drawCtx, savedDrawing);
      if (savedLines) {
        drawFitted(engine.lineCtx, savedLines);
      } else if (currentArtwork.templateId) {
        const tmpl = COLORING_TEMPLATES.find(t => t.id === currentArtwork.templateId);
        if (tmpl) tmpl.render(engine.lineCtx, newSize.width, newSize.height);
      }
      engine.historyStack = [];
      engine.redoStack = [];
      engine.analyzeRegions();
    }
  });

  // Current session artwork state
  let currentArtwork = {
    id: 'art-' + Date.now(),
    title: 'Happy Dinosaur',
    templateId: 'dino',
    createdAt: Date.now()
  };

  // Load default initial template (Dino)
  const defaultTemplate = COLORING_TEMPLATES.find(t => t.id === 'dino') || COLORING_TEMPLATES[0];
  engine.loadTemplate(defaultTemplate);

  // Auto-save debounced handler
  let autoSaveTimeout = null;
  engine.onModified = () => {
    clearTimeout(autoSaveTimeout);
    autoSaveTimeout = setTimeout(async () => {
      try {
        const thumb = engine.getThumbnail(280, 210);
        const drawingData = engine.drawCanvas.toDataURL('image/png');
        await window.portfolioDB.saveArtwork({
          id: currentArtwork.id,
          title: currentArtwork.title,
          templateId: currentArtwork.templateId,
          thumbnail: thumb,
          drawingData
        });
      } catch (err) {
        console.warn('Auto-save skipped:', err);
      }
    }, 1200);
  };

  // -------------------------------------------------------------
  // Tool Selection
  // -------------------------------------------------------------
  const toolButtons = document.querySelectorAll('.tool-btn');
  toolButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      toolButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const tool = btn.dataset.tool;
      engine.currentTool = tool;

      if (window.soundManager) window.soundManager.playToolSelect(tool);
    });
  });

  // -------------------------------------------------------------
  // Color Swatches & Custom Color Picker
  // -------------------------------------------------------------
  const swatches = document.querySelectorAll('.swatch');
  const customColorInput = document.getElementById('custom-color-input');
  const sizeDot = document.getElementById('size-dot');

  const updateSelectedColor = (hex, noteIndex) => {
    engine.currentColor = hex;
    sizeDot.style.background = hex;
    if (window.soundManager) window.soundManager.playColorNote(noteIndex);
  };

  // Picking a color while on Magic switches to the regular Fill so the color is used
  const usePickedColor = () => {
    if (engine.currentTool !== 'magic') return;
    const fillBtn = document.querySelector('.tool-btn[data-tool="bucket"]');
    if (fillBtn) {
      toolButtons.forEach(b => b.classList.remove('active'));
      fillBtn.classList.add('active');
      engine.currentTool = 'bucket';
    }
  };

  swatches.forEach((swatch, index) => {
    swatch.addEventListener('click', () => {
      swatches.forEach(s => s.classList.remove('selected'));
      swatch.classList.add('selected');
      usePickedColor();
      updateSelectedColor(swatch.dataset.color, index);
    });
  });

  if (customColorInput) {
    customColorInput.addEventListener('input', (e) => {
      swatches.forEach(s => s.classList.remove('selected'));
      usePickedColor();
      updateSelectedColor(e.target.value, Math.floor(Math.random() * 12));
    });
  }

  // -------------------------------------------------------------
  // Finished Picture Celebration
  // -------------------------------------------------------------
  const celebration = document.getElementById('celebration');
  const celebrationTitle = document.getElementById('celebration-title');
  let celebrationTimer = null;

  const DANCE_CLASSES = ['dance-stomp', 'dance-blast', 'dance-swim', 'dance-float', 'dance-groove'];

  const getCelebrationTheme = (tmpl) => {
    if (!tmpl) return 'groove';
    const cat = (tmpl.category || '').toLowerCase();
    const id = (tmpl.id || '').toLowerCase();
    if (/sea|ocean|fish|turtle|whale|shark|octopus/.test(cat + ' ' + id)) return 'swim';
    if (/space|vehicle|rocket|car|train|plane|truck|boat/.test(cat + ' ' + id)) return 'blast';
    if (/dino|animal|puppy|kitten|bunny|elephant|bear|lion/.test(cat + ' ' + id)) return 'stomp';
    if (/fantasy|nature|castle|unicorn|butterfly|flower|fairy/.test(cat + ' ' + id)) return 'float';
    return 'groove';
  };

  const danceFrame = (theme) => {
    const cls = `dance-${theme || getCelebrationTheme(engine.currentTemplate)}`;
    DANCE_CLASSES.forEach(c => canvasFrame.classList.remove(c));
    void canvasFrame.offsetWidth; // restart the animation
    canvasFrame.classList.add(cls);
  };
  canvasFrame.addEventListener('animationend', () => {
    DANCE_CLASSES.forEach(c => canvasFrame.classList.remove(c));
  });

  const hideCelebration = () => {
    clearTimeout(celebrationTimer);
    celebration.classList.remove('show');
  };

  const nextPictureBtn = document.getElementById('btn-next-picture');

  const celebrate = () => {
    engine.pageCelebrated = true;
    const tmpl = engine.currentTemplate;
    const learning = !!(tmpl && tmpl.trace);
    const theme = getCelebrationTheme(tmpl);
    celebrationTitle.textContent = learning ? `Great job, ${ARTIST_NAME}!` : `Good job, ${ARTIST_NAME}!`;
    nextPictureBtn.textContent = learning ? 'Next ▶' : '📖 New Picture';
    celebration.classList.add('show');
    danceFrame(theme);
    if (window.soundManager) {
      window.soundManager.playCelebrate();
      setTimeout(() => {
        window.soundManager.speak(learning ? `Great job, ${ARTIST_NAME}! ${tmpl.praise || ''}` : `Good job, ${ARTIST_NAME}! You colored it!`);
      }, 280);
    }
    if (window.fx) {
      window.fx.celebrateTheme(theme);
      window.fx.confetti(140);
      setTimeout(() => {
        window.fx.celebrateTheme(theme);
        window.fx.confetti(80);
      }, 1300);
    }
    clearTimeout(celebrationTimer);
    celebrationTimer = setTimeout(hideCelebration, 9000);
  };

  // -------------------------------------------------------------
  // Page loading & learning page navigation
  // -------------------------------------------------------------
  // The arrows live on the page itself; keep their taps from drawing
  const learnBar = document.getElementById('learn-bar');
  canvasFrame.appendChild(learnBar);
  learnBar.querySelectorAll('button').forEach(btn => btn.addEventListener('pointerdown', e => e.stopPropagation()));

  const sayPrompt = (tmpl) => {
    if (tmpl && tmpl.say && window.soundManager) window.soundManager.speak(tmpl.say);
  };

  const updateLearnBar = (tmpl) => {
    const learning = !!(tmpl && tmpl.trace);
    learnBar.classList.toggle('show', learning);
  };

  const loadPage = (tmpl) => {
    currentArtwork = {
      id: 'art-' + Date.now(),
      title: tmpl.title,
      templateId: tmpl.id,
      createdAt: Date.now()
    };
    hideCelebration();
    engine.loadTemplate(tmpl);
    updateLearnBar(tmpl);
    if (window.soundManager) window.soundManager.playChime();
    sayPrompt(tmpl);
  };

  // Next / previous page within the same learning category
  const stepLearningPage = (dir) => {
    const current = engine.currentTemplate;
    if (!current || !current.trace) return;
    const pages = COLORING_TEMPLATES.filter(t => t.category === current.category);
    const idx = pages.indexOf(current);
    loadPage(pages[(idx + dir + pages.length) % pages.length]);
  };

  document.getElementById('btn-learn-prev').addEventListener('click', () => stepLearningPage(-1));
  document.getElementById('btn-learn-next').addEventListener('click', () => stepLearningPage(1));
  document.getElementById('btn-learn-say').addEventListener('click', () => sayPrompt(engine.currentTemplate));

  // After every fill or stroke, see whether the whole picture is colored
  engine.onAction = () => {
    if (engine.pageCelebrated) return;
    const progress = engine.getColoringProgress();
    if (progress && progress.finished) celebrate();
  };

  document.getElementById('btn-dance-again').addEventListener('click', () => {
    const theme = getCelebrationTheme(engine.currentTemplate);
    danceFrame(theme);
    if (window.soundManager) window.soundManager.playCelebrate();
    if (window.fx) {
      window.fx.celebrateTheme(theme);
      window.fx.confetti(120);
    }
    clearTimeout(celebrationTimer);
    celebrationTimer = setTimeout(hideCelebration, 9000);
  });

  nextPictureBtn.addEventListener('click', () => {
    hideCelebration();
    const tmpl = engine.currentTemplate;
    if (tmpl && tmpl.trace) stepLearningPage(1);
    else document.getElementById('btn-templates').click();
  });

  // -------------------------------------------------------------
  // Brush Size Slider
  // -------------------------------------------------------------
  const sizeSlider = document.getElementById('brush-size-slider');
  const updateBrushSize = (val) => {
    engine.brushSize = parseInt(val, 10);
    const bubbleSize = Math.max(6, Math.min(36, parseInt(val, 10)));
    sizeDot.style.width = bubbleSize + 'px';
    sizeDot.style.height = bubbleSize + 'px';
  };

  if (sizeSlider) {
    sizeSlider.addEventListener('input', (e) => {
      updateBrushSize(e.target.value);
    });
    updateBrushSize(sizeSlider.value);
  }

  // -------------------------------------------------------------
  // Top Bar Actions (Undo, Redo, Clear, Mute, Pencil Mode, Share)
  // -------------------------------------------------------------
  const undoBtn = document.getElementById('btn-undo');
  const redoBtn = document.getElementById('btn-redo');
  const clearBtn = document.getElementById('btn-clear');
  const soundBtn = document.getElementById('btn-sound');
  const pencilModeBtn = document.getElementById('btn-pencil-mode');
  const shareBtn = document.getElementById('btn-share');

  if (undoBtn) {
    undoBtn.addEventListener('click', () => engine.undo());
  }

  if (redoBtn) {
    redoBtn.addEventListener('click', () => engine.redo());
  }

  // Clear with Confirmation Dialog
  const clearModal = document.getElementById('modal-clear');
  const confirmClearBtn = document.getElementById('btn-confirm-clear');
  const cancelClearBtn = document.getElementById('btn-cancel-clear');

  if (clearBtn && clearModal) {
    clearBtn.addEventListener('click', () => {
      clearModal.classList.add('open');
      if (window.soundManager) window.soundManager.playClick();
    });
  }

  if (confirmClearBtn && clearModal) {
    confirmClearBtn.addEventListener('click', () => {
      engine.clearDrawing();
      clearModal.classList.remove('open');
    });
  }

  if (cancelClearBtn && clearModal) {
    cancelClearBtn.addEventListener('click', () => {
      clearModal.classList.remove('open');
      if (window.soundManager) window.soundManager.playClick();
    });
  }

  // Sound toggle
  if (soundBtn) {
    soundBtn.addEventListener('click', () => {
      const isMuted = window.soundManager.toggleMute();
      soundBtn.textContent = isMuted ? '🔇' : '🔊';
      soundBtn.classList.toggle('active', !isMuted);
    });
    soundBtn.textContent = window.soundManager.muted ? '🔇' : '🔊';
    soundBtn.classList.toggle('active', !window.soundManager.muted);
  }

  // Voice picker: every English voice on the device, best natural ones first
  const voiceBtn = document.getElementById('btn-voice');
  const voiceModal = document.getElementById('modal-voice');
  const voiceList = document.getElementById('voice-list');

  const renderVoiceList = () => {
    const sm = window.soundManager;
    const voices = sm.getVoices().filter(v => sm.scoreVoice(v) > -100)
      .sort((a, b) => sm.scoreVoice(b) - sm.scoreVoice(a));
    const chosen = sm.getChosenVoice();
    voiceList.innerHTML = '';
    if (!voices.length) {
      voiceList.innerHTML = '<p class="voice-help">No voices found yet. Close this and try again in a moment.</p>';
      return;
    }
    voices.forEach(v => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = `voice-row ${chosen && chosen.name === v.name ? 'selected' : ''}`;
      const star = /premium|enhanced|neural|natural/i.test(v.name) ? '⭐ ' : '';
      row.innerHTML = `<span>${star}${v.name}</span><small>${v.lang} ▶ Try</small>`;
      row.addEventListener('click', () => {
        sm.setVoice(v.name);
        sm.speak(`Hi ${ARTIST_NAME}! Let's draw something amazing!`, true);
        renderVoiceList();
      });
      voiceList.appendChild(row);
    });
  };

  if (voiceBtn && voiceModal) {
    voiceBtn.addEventListener('click', () => {
      renderVoiceList();
      voiceModal.classList.add('open');
      if (window.soundManager) window.soundManager.playClick();
    });
    document.getElementById('btn-close-voice').addEventListener('click', () => voiceModal.classList.remove('open'));
    if ('speechSynthesis' in window) {
      window.speechSynthesis.addEventListener('voiceschanged', () => {
        if (voiceModal.classList.contains('open')) renderVoiceList();
      });
    }
  }

  // Apple Pencil Only Mode (Palm Rejection)
  if (pencilModeBtn) {
    pencilModeBtn.addEventListener('click', () => {
      engine.pencilOnlyMode = !engine.pencilOnlyMode;
      pencilModeBtn.classList.toggle('active', engine.pencilOnlyMode);
      pencilModeBtn.title = engine.pencilOnlyMode ? 'Apple Pencil Only (Touch Disabled)' : 'Touch & Pencil Enabled';
      if (window.soundManager) window.soundManager.playClick();
    });
  }

  // Share / Export PNG
  if (shareBtn) {
    shareBtn.addEventListener('click', async () => {
      if (window.soundManager) window.soundManager.playChime();
      const merged = engine.exportMergedCanvas();

      merged.toBlob(async (blob) => {
        if (!blob) return;
        const file = new File([blob], `${currentArtwork.title}.png`, { type: 'image/png' });

        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              files: [file],
              title: currentArtwork.title,
              text: 'Check out my drawing from Niaomi Draws!'
            });
          } catch (err) {
            // User cancelled share
          }
        } else {
          // Fallback download
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${currentArtwork.title}.png`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        }
      }, 'image/png');
    });
  }

  // -------------------------------------------------------------
  // Templates Modal
  // -------------------------------------------------------------
  const templatesBtn = document.getElementById('btn-templates');
  const templatesModal = document.getElementById('modal-templates');
  const closeTemplatesBtn = document.getElementById('btn-close-templates');
  const templateGrid = document.getElementById('template-grid');
  const templateTabs = document.getElementById('template-tabs');
  let activeCategory = 'all';
  const thumbCache = {};

  // Small rendered preview of each page (cached after first draw)
  const getThumbnail = (tmpl) => {
    if (!thumbCache[tmpl.id]) {
      const thumb = document.createElement('canvas');
      thumb.width = 240;
      thumb.height = 180;
      tmpl.render(thumb.getContext('2d'), 240, 180);
      thumbCache[tmpl.id] = thumb.toDataURL('image/png');
    }
    return thumbCache[tmpl.id];
  };

  const populateTabs = () => {
    templateTabs.innerHTML = '';
    TEMPLATE_CATEGORIES.forEach(cat => {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = `template-tab ${activeCategory === cat.id ? 'active' : ''}`;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-selected', activeCategory === cat.id ? 'true' : 'false');
      tab.innerHTML = `<span>${cat.icon}</span> ${cat.label}`;
      tab.addEventListener('click', () => {
        activeCategory = cat.id;
        populateTabs();
        populateTemplates();
        if (window.soundManager) window.soundManager.playClick();
      });
      templateTabs.appendChild(tab);
    });
  };

  const populateTemplates = () => {
    templateGrid.innerHTML = '';
    templateGrid.scrollTop = 0;
    COLORING_TEMPLATES.filter(t => (activeCategory === 'all' ? !t.trace : t.category === activeCategory)).forEach(tmpl => {
      const card = document.createElement('div');
      card.className = `template-card ${currentArtwork.templateId === tmpl.id ? 'active' : ''}`;
      card.innerHTML = `
        <img class="template-thumb" src="${getThumbnail(tmpl)}" alt="">
        <div class="template-name">${tmpl.icon} ${tmpl.title}</div>
        <div class="template-tag">${tmpl.category}</div>
      `;

      card.addEventListener('click', () => {
        templatesModal.classList.remove('open');
        loadPage(tmpl);
      });

      templateGrid.appendChild(card);
    });
  };

  if (templatesBtn && templatesModal) {
    templatesBtn.addEventListener('click', () => {
      hideCelebration();
      populateTabs();
      populateTemplates();
      templatesModal.classList.add('open');
      if (window.soundManager) window.soundManager.playClick();
    });
  }

  // Learn button jumps straight to the ABC pages
  const learnBtn = document.getElementById('btn-learn');
  if (learnBtn && templatesBtn) {
    learnBtn.addEventListener('click', () => {
      const current = engine.currentTemplate;
      activeCategory = current && current.trace ? current.category : 'ABC';
      templatesBtn.click();
    });
  }

  if (closeTemplatesBtn && templatesModal) {
    closeTemplatesBtn.addEventListener('click', () => {
      templatesModal.classList.remove('open');
    });
  }

  // -------------------------------------------------------------
  // Sketchbook Portfolio Gallery Modal
  // -------------------------------------------------------------
  const sketchbookBtn = document.getElementById('btn-sketchbook');
  const sketchbookModal = document.getElementById('modal-sketchbook');
  const closeSketchbookBtn = document.getElementById('btn-close-sketchbook');
  const galleryGrid = document.getElementById('gallery-grid');

  const loadSketchbookGallery = async () => {
    galleryGrid.innerHTML = '<div class="empty-state">Loading your gallery...</div>';
    let artworks = [];
    try {
      artworks = await window.portfolioDB.getAllArtworks();
    } catch (err) {
      console.warn('Sketchbook unavailable:', err);
    }

    if (artworks.length === 0) {
      galleryGrid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <div class="empty-icon">🎨</div>
          <h3>Your Sketchbook is Fresh!</h3>
          <p>Color your first page and it will automatically save here.</p>
        </div>
      `;
      return;
    }

    galleryGrid.innerHTML = '';
    artworks.forEach(art => {
      const card = document.createElement('div');
      card.className = 'gallery-card';
      const dateStr = new Date(art.updatedAt || art.createdAt).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      card.innerHTML = `
        <img class="gallery-thumb" src="${art.thumbnail || ''}" alt="${art.title}">
        <div class="gallery-info">
          <div class="gallery-title">${art.title}</div>
          <div class="gallery-date">${dateStr}</div>
          <div class="gallery-actions">
            <button class="gallery-btn load" data-id="${art.id}">Continue</button>
            <button class="gallery-btn delete" data-id="${art.id}">Delete</button>
          </div>
        </div>
      `;

      card.querySelector('.load').addEventListener('click', async () => {
        const fullArt = await window.portfolioDB.getArtwork(art.id);
        if (fullArt) {
          currentArtwork = {
            id: fullArt.id,
            title: fullArt.title,
            templateId: fullArt.templateId,
            createdAt: fullArt.createdAt
          };

          // Re-load template
          if (fullArt.templateId && fullArt.templateId !== 'custom-photo') {
            const tmpl = COLORING_TEMPLATES.find(t => t.id === fullArt.templateId);
            if (tmpl) engine.loadTemplate(tmpl);
            updateLearnBar(tmpl);
          }

          // Restore saved colored drawing layer
          if (fullArt.drawingData) {
            const img = new Image();
            img.onload = () => {
              engine.drawCtx.clearRect(0, 0, engine.width, engine.height);
              engine.drawCtx.drawImage(img, 0, 0, engine.width, engine.height);
            };
            img.src = fullArt.drawingData;
          }

          sketchbookModal.classList.remove('open');
          if (window.soundManager) window.soundManager.playChime();
        }
      });

      card.querySelector('.delete').addEventListener('click', async (e) => {
        e.stopPropagation();
        if (confirm(`Delete "${art.title}"?`)) {
          await window.portfolioDB.deleteArtwork(art.id);
          loadSketchbookGallery();
        }
      });

      galleryGrid.appendChild(card);
    });
  };

  if (sketchbookBtn && sketchbookModal) {
    sketchbookBtn.addEventListener('click', () => {
      loadSketchbookGallery();
      sketchbookModal.classList.add('open');
      if (window.soundManager) window.soundManager.playClick();
    });
  }

  if (closeSketchbookBtn && sketchbookModal) {
    closeSketchbookBtn.addEventListener('click', () => {
      sketchbookModal.classList.remove('open');
    });
  }

  // -------------------------------------------------------------
  // Photo Import & Outline Converter Modal
  // -------------------------------------------------------------
  const photoInput = document.getElementById('photo-file-input');
  const photoModal = document.getElementById('modal-photo-converter');
  const closePhotoBtn = document.getElementById('btn-close-photo');
  const btnStartColoringPhoto = document.getElementById('btn-start-photo-coloring');
  const photoOrigImg = document.getElementById('photo-original-preview');
  const photoConvertedCanvas = document.getElementById('photo-converted-preview');

  let activeConvertedCanvas = null;

  if (photoInput) {
    photoInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (loadEvt) => {
        const img = new Image();
        img.onload = () => {
          photoOrigImg.src = img.src;

          // Convert photo to line art outline matching current canvas dimensions
          activeConvertedCanvas = window.convertImageToColoringOutline(img, engine.width, engine.height);

          // Show in preview
          photoConvertedCanvas.width = activeConvertedCanvas.width;
          photoConvertedCanvas.height = activeConvertedCanvas.height;
          const pCtx = photoConvertedCanvas.getContext('2d');
          pCtx.drawImage(activeConvertedCanvas, 0, 0);

          photoModal.classList.add('open');
          if (window.soundManager) window.soundManager.playPop();
        };
        img.src = loadEvt.target.result;
      };
      reader.readAsDataURL(file);
      photoInput.value = ''; // reset so same photo can be re-selected
    });
  }

  if (btnStartColoringPhoto && photoModal) {
    btnStartColoringPhoto.addEventListener('click', () => {
      if (activeConvertedCanvas) {
        currentArtwork = {
          id: 'art-' + Date.now(),
          title: 'Photo Outline',
          templateId: 'custom-photo',
          createdAt: Date.now()
        };
        engine.loadOutlineCanvas(activeConvertedCanvas);
        updateLearnBar(null);
        photoModal.classList.remove('open');
        if (window.soundManager) window.soundManager.playChime();
      }
    });
  }

  if (closePhotoBtn && photoModal) {
    closePhotoBtn.addEventListener('click', () => {
      photoModal.classList.remove('open');
    });
  }

  // Register Service Worker for 100% Offline PWA operation
  if ('serviceWorker' in navigator) {
    try {
      await navigator.serviceWorker.register('./sw.js');
      console.log('Coloring Book Service Worker registered successfully');
    } catch (err) {
      console.warn('Service worker registration failed:', err);
    }
  }
});
