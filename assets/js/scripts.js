/* AHDOOMA theme: mobile menu, active menu glow and background motion. */
(function () {
   var toggle = document.querySelector('.js-menu-toggle');
   var topbar = document.querySelector('.js-topbar');

   if (toggle && topbar) {
      toggle.addEventListener('click', function () {
         var open = topbar.classList.toggle('is-open');
         toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });

      document.addEventListener('keydown', function (e) {
         if (e.key === 'Escape' && topbar.classList.contains('is-open')) {
            topbar.classList.remove('is-open');
            toggle.setAttribute('aria-expanded', 'false');
            toggle.focus();
         }
      });
   }

   /* Sticky bar and back-to-top button: one scroll listener for both. */
   var sticky = !!topbar && topbar.classList.contains('topbar--sticky');
   var toTop = document.querySelector('.js-to-top');
   var ring = toTop ? toTop.querySelector('.to-top__progress') : null;

   if (sticky || toTop) {
      var scrollQueued = false;
      var onScroll = function () {
         var y = window.pageYOffset || document.documentElement.scrollTop || 0;
         scrollQueued = false;

         if (sticky) { topbar.classList.toggle('is-scrolled', y > 24); }

         if (toTop) {
            var max = document.documentElement.scrollHeight - window.innerHeight;
            toTop.classList.toggle('is-visible', max > 0 && y > Math.min(window.innerHeight * 0.6, 480));
            if (ring) { ring.style.strokeDashoffset = (100 - (max > 0 ? Math.min(y / max, 1) * 100 : 0)).toFixed(1); }
         }
      };
      var queueScroll = function () {
         if (!scrollQueued) { scrollQueued = true; window.requestAnimationFrame(onScroll); }
      };

      if (toTop) {
         toTop.hidden = false;
         toTop.addEventListener('click', function () {
            var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
         });
      }

      window.addEventListener('scroll', queueScroll, { passive: true });
      window.addEventListener('resize', queueScroll);
      onScroll();
   }

   /* Pause the background while the tab is hidden, to save battery. */
   var bg = document.querySelector('.bg');
   if (bg) {
      document.addEventListener('visibilitychange', function () {
         bg.classList.toggle('is-paused', document.hidden);
      });
   }

   /* Hero background video */
   var video = document.querySelector('.js-hero-video');
   if (video) {
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
      var phone = window.matchMedia('(max-width: 47.99em)');
      var src = video.getAttribute('data-src').trim();
      var started = false;

      if (!/^(https?:)?\/\//.test(src) && src.charAt(0) !== '/') {
         src = video.getAttribute('data-base') + src;
      }

      var showStill = function () {
         if (video.getAttribute('poster')) {
            video.classList.add('is-ready');
         }
      };

      var start = function () {
         if (started) { return; }
         started = true;
         video.muted = true;
         video.src = src;
         video.addEventListener('error', function () { video.remove(); });
         video.addEventListener('playing', function () { video.classList.add('is-ready'); }, { once: true });
         var p = video.play();
         if (p && p.catch) { p.catch(showStill); }
      };

      if (reduce.matches || (video.getAttribute('data-mobile') === '0' && phone.matches)) {
         showStill();
      } else {
         start();

         /* soft fade at the loop point instead of a hard cut */
         video.addEventListener('timeupdate', function () {
            if (!video.duration) { return; }
            var left = video.duration - video.currentTime;
            video.classList.toggle('is-looping', left < .5 || video.currentTime < .15);
         });

         /* pause while the hero is off screen or the tab is hidden */
         if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (entries) {
               entries.forEach(function (entry) {
                  if (entry.isIntersecting && !document.hidden) { video.play().catch(function () {}); }
                  else { video.pause(); }
               });
            }).observe(video);
         }
         document.addEventListener('visibilitychange', function () {
            if (document.hidden) { video.pause(); } else { video.play().catch(function () {}); }
         });
      }
   }

   /* Email links: encode the subject line properly (the template can only do a basic job). */
   Array.prototype.forEach.call(document.querySelectorAll('a[href^="mailto:"][data-subject]'), function (link) {
      var address = link.getAttribute('href').replace(/^mailto:/, '').split('?')[0];
      link.setAttribute('href', 'mailto:' + address + '?subject=' + encodeURIComponent(link.getAttribute('data-subject')));
   });

   /* "Copy email address": a fallback for visitors whose device has no email app set up. */
   Array.prototype.forEach.call(document.querySelectorAll('.js-copy-email'), function (button) {
      var label = button.textContent, timer;
      button.hidden = false;

      var done = function () {
         button.textContent = button.getAttribute('data-copied');
         button.classList.add('is-copied');
         window.clearTimeout(timer);
         timer = window.setTimeout(function () {
            button.textContent = label;
            button.classList.remove('is-copied');
         }, 2200);
      };

      var legacyCopy = function (text) {
         var field = document.createElement('textarea');
         field.value = text;
         field.setAttribute('readonly', '');
         field.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
         document.body.appendChild(field);
         field.select();
         try { if (document.execCommand('copy')) { done(); } } catch (err) {}
         field.remove();
      };

      button.addEventListener('click', function () {
         var text = button.getAttribute('data-email');
         if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(done, function () { legacyCopy(text); });
         } else {
            legacyCopy(text);
         }
      });
   });

   /* Soft page transitions, for browsers without built-in ones:
      fade the page out before following a link to another page of this site. */
   var root = document.documentElement;
   if (document.body.getAttribute('data-fade') === '1' && root.classList.contains('fade-fallback') &&
       !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.addEventListener('click', function (e) {
         if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) { return; }
         var link = e.target.closest ? e.target.closest('a[href]') : null;
         if (!link || link.target === '_blank' || link.hasAttribute('download')) { return; }
         var url;
         try { url = new URL(link.href, location.href); } catch (err) { return; }
         if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)) { return; }
         /* same page (an anchor link such as #connect-title): let the browser scroll */
         if (url.pathname === location.pathname && url.search === location.search) { return; }

         e.preventDefault();
         root.classList.add('is-leaving');
         var wait = parseFloat(getComputedStyle(root).getPropertyValue('--page-fade')) || 0.45;
         window.setTimeout(function () { location.href = url.href; }, wait * 600);
      });
      /* coming back with the Back button must not show a faded-out page */
      window.addEventListener('pageshow', function () { root.classList.remove('is-leaving'); });
   }

   /* Custom cursor: only for a real mouse or trackpad */
   var cursorStyle = document.body.getAttribute('data-cursor');
   var cursorImage = document.body.getAttribute('data-cursor-image');
   var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

   if ((cursorStyle === 'ring' || (cursorStyle === 'image' && cursorImage)) && finePointer.matches) {
      var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var cursor = document.createElement('div');
      var lead, trail = null;

      cursor.className = 'cursor';
      cursor.setAttribute('aria-hidden', 'true');

      if (cursorStyle === 'image') {
         cursor.className += ' cursor--' + (document.body.getAttribute('data-cursor-anchor') === 'corner' ? 'corner' : 'center');
         lead = document.createElement('div');
         lead.className = 'cursor__image';
         var img = document.createElement('img');
         img.alt = '';
         img.src = cursorImage;
         /* if the image can't load, give the normal cursor back */
         img.addEventListener('error', function () {
            document.documentElement.classList.remove('has-cursor');
            cursor.remove();
         });
         lead.appendChild(img);
         cursor.appendChild(lead);
      } else {
         trail = document.createElement('div');
         trail.className = 'cursor__ring';
         trail.appendChild(document.createElement('span'));
         lead = document.createElement('div');
         lead.className = 'cursor__dot';
         lead.appendChild(document.createElement('span'));
         cursor.appendChild(trail);
         cursor.appendChild(lead);
      }

      document.body.appendChild(cursor);

      var x = 0, y = 0, tx = 0, ty = 0, moved = false, ticking = false;
      var place = function (el, px, py) { el.style.transform = 'translate3d(' + px + 'px,' + py + 'px,0)'; };

      /* the ring eases toward the pointer; the dot (or image) sits exactly on it */
      var frame = function () {
         tx += (x - tx) * 0.2;
         ty += (y - ty) * 0.2;
         if (Math.abs(x - tx) < 0.1 && Math.abs(y - ty) < 0.1) {
            tx = x; ty = y; ticking = false;
         } else {
            window.requestAnimationFrame(frame);
         }
         place(trail, tx, ty);
      };

      var linkSel = 'a, button, .btn, [role="button"], label, summary, .tile';
      var textSel = 'input, textarea, select, [contenteditable], iframe, video[controls]';

      document.addEventListener('mousemove', function (e) {
         x = e.clientX; y = e.clientY;
         place(lead, x, y);

         if (!moved) {
            moved = true;
            tx = x; ty = y;
            document.documentElement.classList.add('has-cursor');
            cursor.classList.add('is-visible');
         }

         if (trail) {
            if (still) { place(trail, x, y); }
            else if (!ticking) { ticking = true; window.requestAnimationFrame(frame); }
         }

         var t = e.target;
         if (t && t.closest) {
            cursor.classList.toggle('is-link', !!t.closest(linkSel));
            cursor.classList.toggle('is-text', !!t.closest(textSel));
         }
      }, { passive: true });

      document.addEventListener('mousedown', function () { cursor.classList.add('is-down'); });
      document.addEventListener('mouseup', function () { cursor.classList.remove('is-down'); });
      document.documentElement.addEventListener('mouseleave', function () { cursor.classList.remove('is-visible'); });
      document.documentElement.addEventListener('mouseenter', function () { if (moved) { cursor.classList.add('is-visible'); } });
      /* a touch on a laptop touchscreen hides it until the mouse moves again */
      document.addEventListener('touchstart', function () { cursor.classList.remove('is-visible'); moved = false; document.documentElement.classList.remove('has-cursor'); }, { passive: true });
   }
})();
