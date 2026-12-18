(function () {
  const assetBase = new URL('assets/', document.currentScript.src).href;
  const pad = number => String(number).padStart(3, '0');
  const displayCard = snapshot => snapshot.currentCard.stamps === 0 && snapshot.currentCard.number > 1
    ? snapshot.cards.find(card => card.number === snapshot.currentCard.number - 1 && card.stamps === 10)?.number || snapshot.currentCard.number
    : snapshot.currentCard.number;
  const date = value => value ? new Intl.DateTimeFormat('en-GB', {day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Makassar'}).format(new Date(value)) : '';
  const cardDate = value => {
    if(!value) return null;
    const parts = new Intl.DateTimeFormat('en-GB', {day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Asia/Makassar'}).formatToParts(new Date(value));
    const part = type => parts.find(item => item.type === type)?.value || '';
    return {day:part('day'),month:part('month'),year:part('year').slice(-2)};
  };
  const node = (tag, className, content) => {
    const element = document.createElement(tag);
    if(className) element.className = className;
    if(content !== undefined) element.textContent = content;
    return element;
  };

  function stableInk(member, card, slot) {
    const key = `${member}:${card}:${slot}`;
    let hash = 2166136261;
    for(const char of key) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
    const channel = shift => (hash >>> shift) & 15;
    return {
      x: `${(channel(0)-7.5)*.62}%`,
      y: `${(channel(4)-7.5)*.5}%`,
      tilt: `${(channel(8)-7.5)*1.16}deg`,
      pressure: String(.93 + channel(12)*.005),
      opacity: String(.74 + channel(16)*.011),
      grain: `${channel(20)*2}px ${channel(24)*2}px`
    };
  }

  const rewardKey = reward => reward.christmasGift ? 'christmas-2026' : reward.paperCardNumber
    ? `paper:${reward.paperCardNumber}:${reward.paperAtStamp}` : `${reward.cardNumber}:${reward.atStamp}`;
  function ticket(reward, enlarged = false, stale = false) {
    const article = node('article', `rc-ticket is-${reward.status}`);
    if(reward.christmasGift) article.classList.add('rc-present');
    const copy = node('div', 'rc-ticket-copy');
    const stamp = String(reward.paperAtStamp??reward.atStamp).padStart(2,'0');
    const card = `${reward.paperCardNumber?'paper card':'card'} ${pad(reward.paperCardNumber??reward.cardNumber)}`;
    const heading = node('div','rc-ticket-heading');
    if(reward.christmasGift) heading.append(node('span','rc-ticket-tag','\u2733 CHRISTMAS GIFT'),node('span','rc-ticket-source','2026'));
    else heading.append(node('span','rc-ticket-tag','\u2702 COUPON'),node('span','rc-ticket-source',`${card.toUpperCase()} / STAMP ${stamp}`));
    const title = node('h3','','FREE C-41');
    title.append(node('span','','DEVELOP + SCAN'));
    const meta = node('dl','rc-ticket-meta');
    const field = (label,value) => {
      const group = node('div'), detail = node('dd','',value);
      group.append(node('dt','',label),detail);meta.append(group);return detail;
    };
    if(reward.status === 'ready' && reward.expiresAt) {
      field('VALID UNTIL',date(reward.expiresAt).toUpperCase());
      const days = Math.max(0, Math.ceil((new Date(reward.expiresAt).getTime()-Date.now())/86400000));
      const rail = node('span','rc-ticket-rail');rail.setAttribute('aria-hidden','true');
      for(let i=0;i<7;i++)rail.append(node('span',i<days?'is-filled':''));
      field(days===0?'LAST DAY':`${days} ${days===1?'DAY':'DAYS'} LEFT`,'').append(rail);
    } else if(reward.status === 'expired' && reward.expiresAt) field('EXPIRED',date(reward.expiresAt).toUpperCase());
    else if(reward.status === 'used' && reward.usedAt) field('REDEEMED',date(reward.usedAt).toUpperCase());
    else if(reward.status === 'verify') field('CHECK DATE','Ask staff to check the paper stamp date.');
    const detail = reward.status === 'ready'
      ? enlarged ? 'Show this voucher at the lab. Staff will redeem it for one free roll.' : 'One roll, on us. Show this voucher at Saujana Film Lab Bali.'
      : reward.status === 'used' ? 'This voucher has already been redeemed.'
        : reward.status === 'expired' ? 'This voucher is no longer valid.' : 'Staff need to check the stamp date before redemption.';
    copy.append(heading,title,node('p','rc-ticket-detail',detail),meta,
      node('p','rc-ticket-terms','C-41 only. No B&W or ECN-2.'));
    const stub = node('div','rc-ticket-stub');
    stub.append(node('span','rc-ticket-status',reward.status === 'ready' ? (stale ? 'CHECK LIVE' : 'READY') : reward.status === 'used' ? 'REDEEMED' : reward.status === 'verify' ? 'CHECK DATE' : reward.status.toUpperCase()));
    if(reward.status==='ready' && !stale) {
      const bars=node('span','rc-ticket-bars');bars.setAttribute('aria-hidden','true');
      stub.append(bars,node('span','rc-ticket-show',enlarged?'SHOW TO STAFF':'SHOW VOUCHER'));
    }
    article.append(copy,stub);
    if(enlarged || reward.status === 'ready') {
      const button = node('button','rc-ticket-action');
      button.type = 'button';
      button.setAttribute('aria-label',enlarged?'Close enlarged voucher':reward.christmasGift?'Show Christmas gift voucher':`Show voucher for ${card}, stamp ${stamp}`);
      if(enlarged) button.autofocus = true;
      else {
        button.dataset.reward = rewardKey(reward);
        button.setAttribute('aria-haspopup','dialog');
      }
      article.append(button);
    }
    return article;
  }

  // The theme is set in the head, before the first paint. Leave link errors readable.
  if (document.documentElement.dataset.rollCallGift === 'true') {
    const checkLink = () => {
      const token = new URLSearchParams(location.hash.slice(1)).get('token');
      document.documentElement.classList.toggle('rc-gift-invalid', !/^[A-Za-z0-9_-]{43}$/.test(token || ''));
    };
    checkLink();
    window.addEventListener('hashchange',checkLink);
  }

  function createGiftSequence(dialog, mount, heading, replay, reduced) {
    const root = dialog.closest('.rc-experience');
    const stage = mount.parentElement;
    const open = dialog.querySelector('#rc-gift-open');
    const name = dialog.querySelector('#rc-gift-display-name');
    const recipient = dialog.querySelector('#rc-gift-recipient');
    const sleeve = dialog.querySelector('.rc-gift-package');
    const pullout = dialog.querySelector('#rc-gift-pullout');
    let timer, flight, seenKey;
    const phase = next => { dialog.dataset.phase = next; };
    const inIntro = () => ['title','name','landing'].includes(dialog.dataset.phase);

    function fitName() {
      for (const field of [name,recipient]) {
        field.style.removeProperty('font-size');
        const width = field.parentElement.clientWidth - 4;
        if (width > 0 && field.offsetWidth > width) {
          const size = parseFloat(getComputedStyle(field).fontSize);
          field.style.fontSize = size * width / field.offsetWidth + 'px';
        }
      }
    }

    function park() {
      clearTimeout(timer);
      flight?.cancel();
      phase('sleeve');
      fitName();
      open.focus({preventScroll:true});
    }

    function label() {
      if (!dialog.open) return;
      if (reduced.matches) return park();
      const from = name.getBoundingClientRect();
      phase('landing');
      const to = recipient.getBoundingClientRect();
      const x = to.left - from.left + (to.width - from.width) / 2;
      const y = to.top - from.top + (to.height - from.height) / 2;
      flight = name.animate([
        {transform:'none',color:getComputedStyle(name).color},
        {transform:`translate(${x}px,${y}px) scale(${to.width / from.width})`,color:getComputedStyle(recipient).color}
      ],{duration:460,easing:'cubic-bezier(.55,.02,.18,1)',fill:'both'});
      flight.onfinish = park;
    }

    // The empty stage retains the exact footprint of the live, interactive card.
    function placeCard() {
      const to = stage.getBoundingClientRect();
      const paper = sleeve.getBoundingClientRect();
      const scale = paper.width * .86 / to.width;
      const x = paper.left - to.left + (paper.width - to.width) / 2;
      const y = paper.top - to.top + (paper.height - to.height) / 2;
      // Travel with the pocket until the fold clears, then draw up without overshooting.
      const draw = paper.height * .16;
      const top = paper.top + (paper.height - to.height * scale) / 2;
      Object.assign(pullout.style,{left:to.left+'px',top:to.top+'px',width:to.width+'px'});
      pullout.style.setProperty('--draw',draw+'px');
      pullout.style.setProperty('--edge',Math.min(draw,Math.max(0,to.top-top))+'px');
      pullout.style.setProperty('--inside',`translate(${x}px,${y}px) scale(${scale})`);
    }

    function finish() {
      if (!dialog.open) return;
      if (mount.parentElement === pullout) stage.append(mount);
      pullout.hidden = true;
      root.classList.add('is-gift-unwrapped');
      dialog.close();
      if (!replay) try { localStorage.setItem(seenKey,'1'); } catch {}
      heading.focus({preventScroll:true});
    }

    function resize() {
      if (dialog.dataset.phase === 'unwrapping') placeCard();
      else if (dialog.dataset.phase === 'landing') park();
      else fitName();
    }
    function motionChange() {
      if (!reduced.matches) return;
      if (inIntro()) park();
      else if (dialog.dataset.phase === 'unwrapping') finish();
    }
    dialog.addEventListener('click', () => { if (inIntro()) park(); });
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      if (inIntro()) park();
    });
    open.addEventListener('click', () => {
      if (dialog.dataset.phase !== 'sleeve') return;
      if (reduced.matches) return finish();
      pullout.append(mount);
      pullout.hidden = false;
      phase('unwrapping');
      placeCard();
      const travel = pullout.getAnimations()[0];
      if (travel) travel.onfinish = finish;
      else finish();
    });
    dialog.addEventListener('close', () => {
      clearTimeout(timer);
      flight?.cancel();
      window.removeEventListener('resize',resize);
      reduced.removeEventListener('change',motionChange);
    });
    return {
      setName(firstName) {
        name.textContent = recipient.textContent = firstName || 'You';
        if (dialog.open) fitName();
      },
      show(number) {
        seenKey = `roll-call-christmas-2026-opened:${number}`;
        try {
          if (!replay && localStorage.getItem(seenKey) === '1') {
            root.classList.add('is-gift-seen');
            return;
          }
        } catch {}
        phase(reduced.matches ? 'sleeve' : 'title');
        dialog.showModal();
        window.scrollTo(0,0);
        window.addEventListener('resize',resize);
        reduced.addEventListener('change',motionChange);
        fitName();
        if (reduced.matches) return park();
        dialog.focus({preventScroll:true});
        timer = setTimeout(() => {
          phase('name');
          timer = setTimeout(label,1580);
        },1160);
      }
    };
  }

  function create(root) {
    const gift = document.documentElement.dataset.rollCallGift === 'true';
    const replayGift = gift && ['localhost','127.0.0.1','[::1]'].includes(location.hostname)
      && new URLSearchParams(location.search).get('preview') === '1';
    root.classList.remove('is-gift-unwrapped','is-gift-seen');
    root.innerHTML = `
      <div class="rc-intro">
        <p class="rc-title-sub">ROLL CALL / LOYALTY CARD</p>
        <h1 class="rc-print-title"${gift?' tabindex="-1"':''}>${gift?'Merry Christmas':'Welcome back'}</h1>
        <p class="rc-member-line"><strong id="rc-page-name"></strong><span id="rc-page-number"></span></p>
        <dl class="rc-member-stats">
          <div><dt>ROLLS STAMPED</dt><dd id="rc-total-stamps"></dd></div><div><dt>CARDS DONE</dt><dd id="rc-total-cards"></dd></div><div><dt>REWARDS READY</dt><dd id="rc-total-ready"></dd></div>
        </dl>
        <div class="rc-film-progress"><div class="rc-film-heading"><span>THIS CARD</span><strong id="rc-film-count"></strong></div><div class="rc-film-strip" id="rc-film-strip" aria-hidden="true"></div><p id="rc-story"></p></div>
      </div>
      <div class="rc-card-area">
      <div class="rc-card-nav"><span id="rc-card-counter"></span><label>VIEW CARD <select id="rc-card-select" aria-label="Choose Roll Call card"></select></label></div>
      <div class="rc-card-stage">
        <div class="rc-card-mount"><button type="button" class="rc-card-button" id="rc-flip" aria-label="Flip Roll Call card to its stamp side" aria-pressed="false" title="Flip card">
          <span class="rc-card-rotator">
            <span class="rc-card-face rc-front">
              <img class="rc-card-art" src="${assetBase}roll-call-front.png" alt="" aria-hidden="true">
              <span class="rc-cover-card" id="rc-cover-card"></span>
              <span class="rc-cover-date" id="rc-cover-date"><span id="rc-cover-day"></span><span id="rc-cover-month"></span><span id="rc-cover-year"></span></span>
              <span class="rc-cover-issued-number" id="rc-cover-issued-number"></span>
              <span class="rc-cover-member"><strong id="rc-cover-name"></strong><span id="rc-cover-number"></span></span>
            </span>
            <span class="rc-card-face rc-back">
              <img class="rc-card-art" src="${assetBase}roll-call-back.png" alt="" aria-hidden="true">
              <span class="rc-stamp-grid" id="rc-stamps" aria-hidden="true"></span>
            </span>
          </span>
        </button></div>
      </div>
      <div class="rc-card-foot">
        <div class="rc-card-controls">
          <div class="rc-card-sides" role="group" aria-label="Card side"><button type="button" id="rc-show-cover" aria-pressed="true">COVER</button><button type="button" id="rc-turn-control" aria-pressed="false">STAMPS</button></div>
          <button type="button" id="rc-replay" hidden><span aria-hidden="true">&#8635;</span> REPLAY</button>
        </div>
        <button type="button" id="rc-story-trigger" class="rc-story-trigger" aria-label="Share this! Open Story preview" title="Share to Story" aria-haspopup="dialog" hidden>
          <svg class="rc-story-icon" xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
            <path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>
          </svg>
          <span class="rc-story-label">share this!</span>
        </button>
        <p id="rc-progress-text"></p>
      </div>
      </div>
        ${gift?`<aside class="rc-gift-note" aria-labelledby="rc-gift-greeting">
          <h2 id="rc-gift-greeting">A note from your lab</h2>
          <p id="rc-gift-salutation"></p>
          <p>Happy holidays! Thanks for trusting us with your film this year.</p>
          <p id="rc-present-note" hidden>As a thank-you, here&rsquo;s a voucher for <strong>one free C-41 develop + scan</strong>.</p>
          <p>Every paid roll we develop and scan earns a stamp on your Roll Call card. Collect five to earn a voucher.</p>
          <p class="rc-gift-signature">Suksma,<br>the team at Saujana Film Lab Bali</p>
        </aside>`:''}
      <div class="rc-below">
        <section class="rc-rewards" aria-labelledby="rc-rewards-title"><div class="rc-section-heading"><h2 id="rc-rewards-title" tabindex="-1">Your rewards</h2><span id="rc-ready-count" class="rc-ready-count"></span></div><div id="rc-ready-list" class="rc-ticket-list"></div><details id="rc-history" class="rc-disclosure"><summary id="rc-history-label"></summary><div id="rc-history-list" class="rc-ticket-list"></div></details></section>
      </div>
      <section class="rc-rules" aria-labelledby="rc-rules-title">
        <h2 id="rc-rules-title">HOW ROLL CALL WORKS</h2>
        <ol><li><strong aria-hidden="true">01</strong><p>Every paid roll we develop and scan earns a stamp. C-41, B&amp;W, or ECN-2.</p></li>
        <li><strong aria-hidden="true">02</strong><p>Land on stamp 5 or 10 and unlock a free C-41 develop + scan.</p></li>
        <li><strong aria-hidden="true">03</strong><p>Open a ready voucher and show it to staff within 30 days. Staff redeem it at the lab.</p></li></ol>
        <p class="rc-rules-note">Rewards are for C-41 only. Free rolls don’t earn stamps. Redeemed vouchers move to your history.</p>
      </section>
      <div class="rc-signoff"><strong>SUKSMA! FOR<br>KEEPING FILM ALIVE.</strong><img src="${assetBase}../../download-countdown-neggie.webp" width="64" height="64" alt=""></div>
      <dialog class="rc-coupon-dialog" id="rc-coupon-dialog" aria-label="Roll Call reward coupon">
        <p id="rc-coupon-warning" class="rc-coupon-warning" role="alert" hidden>Could not refresh this coupon. Ask our staff to check its status in Roll Call Office.</p>
        <div id="rc-coupon-content"></div>
      </dialog>
      <dialog class="rc-story-dialog" id="rc-story-dialog" aria-labelledby="rc-story-title">
        <header><h2 id="rc-story-title">Share to Story</h2><button type="button" class="rc-story-close" autofocus>Done</button></header>
        <div class="rc-story-preview"></div>
        <p class="rc-story-status" role="status"></p>
        <div class="rc-story-actions">
          <button type="button" class="rc-story-retry" hidden>Try again</button>
          <button type="button" class="rc-story-share" hidden>Share image</button>
          <a class="rc-story-download" hidden>Save Story image</a>
        </div>
      </dialog>
      ${gift?`<dialog class="rc-gift-reveal" id="rc-gift-reveal" aria-label="Roll Call Christmas Special" tabindex="-1">
        <div class="rc-gift-title" aria-hidden="true"><span>Happy</span><span>Holidays</span></div>
        <div class="rc-gift-name-beat" aria-hidden="true"><strong id="rc-gift-display-name"></strong></div>
        <button type="button" class="rc-gift-skip">Skip to the sleeve</button>
        <div class="rc-gift-sleeve-stage">
          <div class="rc-gift-package">
            <div class="rc-gift-lid" aria-hidden="true"><div class="rc-gift-flap"><span class="rc-gift-seal">&#10035;</span></div></div>
            <div class="rc-gift-pullout" id="rc-gift-pullout" aria-hidden="true" inert hidden></div>
            <div class="rc-gift-wrap">
              <span class="rc-gift-band">
                <span class="rc-gift-imprint">
                  <span class="rc-gift-wordmark" role="img" aria-label="Saujana Film Lab Bali"></span>
                  <span class="rc-gift-edition">Christmas<br>Special</span>
                </span>
                <span class="rc-gift-address"><strong id="rc-gift-recipient"></strong></span>
              </span>
            </div>
          </div>
          <button type="button" id="rc-gift-open">Unwrap your card</button>
        </div>
      </dialog>`:''}`;
    const get = id => root.querySelector(`#${id}`);
    const flip = get('rc-flip');
    const picker = get('rc-card-select');
    const coupon = get('rc-coupon-dialog');
    const couponContent = get('rc-coupon-content');
    const couponWarning = get('rc-coupon-warning');
    const reveal = get('rc-gift-reveal');
    let snapshot = null, chosenCard = 1, markerTimer;
    let openReward = null, backdropDown = false, stale = false;
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const hover = matchMedia('(hover: hover) and (pointer: fine)');
    const giftSequence = reveal && createGiftSequence(reveal,flip.parentElement,root.querySelector('.rc-print-title'),replayGift,still);
    const storyTrigger = get('rc-story-trigger');
    if (window.RollCallStory) {
      window.RollCallStory.attach(get('rc-story-dialog'),storyTrigger,() => {
        const card = snapshot.cards.find(item=>item.number===chosenCard) || snapshot.currentCard;
        const memberNumber = snapshot.member.number;
        const firstName = snapshot.member.name.trim().split(/\s+/)[0];
        return {
          christmas:document.documentElement.dataset.rollCallTheme === 'christmas',firstName,
          number:pad(card.number),stamps:card.stamps,totalStamps:snapshot.totalStamps,
          captionIndex:Array.from(memberNumber).reduce((hash,char)=>(hash*31+char.codePointAt(0))>>>0,card.number),
          inks:Array.from({length:card.stamps},(_,i)=>stableInk(memberNumber,card.number,i+1))
        };
      });
      storyTrigger.hidden = false;
    }

    function syncTickets(container, tickets) {
      if(container.childNodes.length !== tickets.length || tickets.some((item,i) => !item.isEqualNode(container.childNodes[i]))) {
        container.replaceChildren(...tickets);
      }
    }

    function syncCoupon() {
      const reward = snapshot?.rewards.find(item => rewardKey(item) === openReward);
      if(!reward) {
        if(coupon.open) coupon.close();
        return;
      }
      couponWarning.hidden = !stale;
      const updated = ticket(reward,true,stale);
      if(!updated.isEqualNode(couponContent.firstChild)) {
        couponContent.replaceChildren(updated);
        if(coupon.open) updated.querySelector('button').focus({preventScroll:true});
      }
    }

    get('rc-ready-list').addEventListener('click', event => {
      const key = event.target.closest('button[data-reward]')?.dataset.reward;
      const reward = snapshot?.rewards.find(item => item.status === 'ready' && rewardKey(item) === key);
      if(!reward || coupon.open) return;
      openReward = key;
      backdropDown = false;
      syncCoupon();
      coupon.showModal();
    });
    coupon.addEventListener('pointerdown', event => {backdropDown = event.target === coupon;});
    coupon.addEventListener('click', event => {
      if((event.target === coupon && backdropDown) || event.target.closest('.rc-ticket-action')) coupon.close();
      backdropDown = false;
    });
    coupon.addEventListener('close', () => {
      if(coupon.open) return;
      const trigger = Array.from(root.querySelectorAll('button[data-reward]')).find(button => button.dataset.reward === openReward);
      if(trigger) trigger.focus({preventScroll:true});
      else get('rc-rewards-title')?.focus({preventScroll:true});
      openReward = null;
      couponContent.replaceChildren();
    });

    function playInk(inks, delay) {
      const all = Array.from(root.querySelectorAll('.rc-ink'));
      all.forEach(ink => ink.classList.remove('is-new'));
      const marker = root.querySelector('.rc-next-stamp');
      clearTimeout(markerTimer);
      marker?.classList.remove('is-queued');
      if(still.matches || !inks.length) return;
      // Commit the reset so Replay restarts an animation that is already in progress.
      void flip.offsetWidth;
      inks.forEach((ink,index) => {
        ink.style.setProperty('--ink-delay', `${delay + index * 200}ms`);
        ink.classList.add('is-new');
      });
      if(marker) {
        marker.classList.add('is-queued');
        markerTimer = setTimeout(() => marker.classList.remove('is-queued'), delay + (inks.length - 1) * 200 + 480);
      }
    }

    function turn(stamps, reveal = true) {
      const changed = stamps !== flip.classList.contains('is-back');
      flip.classList.toggle('is-back', stamps);
      if(changed && !still.matches) {
        flip.style.removeProperty('--tilt-x');flip.style.removeProperty('--tilt-y');
        const mount = flip.parentElement;
        mount.getAnimations().forEach(animation => animation.cancel());
        mount.animate([{transform:'translateY(0)'},{transform:'translateY(-13px) scale(1.022)',offset:.43},{transform:'translateY(0)'}],{duration:620,easing:'cubic-bezier(.25,.65,.25,1)'});
      }
      flip.setAttribute('aria-pressed', String(stamps));
      const card = snapshot?.cards.find(item => item.number === chosenCard);
      flip.setAttribute('aria-label', card ? `${stamps ? 'Stamp side' : 'Cover'} of Roll Call card ${pad(chosenCard)} for ${snapshot.member.name}, ${card.stamps} of 10 stamps. Flip to ${stamps ? 'cover' : 'stamps'}.` : 'Flip Roll Call card');
      flip.title = stamps ? 'Show cover' : 'Show stamps';
      get('rc-turn-control').setAttribute('aria-pressed',String(stamps));
      get('rc-show-cover').setAttribute('aria-pressed',String(!stamps));
      get('rc-replay').hidden = !stamps || !card?.stamps || still.matches;
      if(changed && reveal) playInk(stamps ? Array.from(root.querySelectorAll('.rc-ink')) : [], 640);
    }
    flip.addEventListener('click', () => turn(!flip.classList.contains('is-back')));
    get('rc-turn-control').addEventListener('click', () => turn(true));
    get('rc-show-cover').addEventListener('click', () => turn(false));
    get('rc-replay').addEventListener('click', () => {
      const lift = flip.parentElement.getAnimations()[0];
      playInk(Array.from(root.querySelectorAll('.rc-ink')), lift ? Math.max(50, 640 - (lift.currentTime || 0)) : 50);
    });
    const updateMotion = () => {
      if(!root.contains(flip)){still.removeEventListener('change',updateMotion);return;}
      if(still.matches){flip.parentElement.getAnimations().forEach(animation => animation.cancel());playInk([],0);}
      turn(flip.classList.contains('is-back'),false);
    };
    still.addEventListener('change',updateMotion);
    flip.addEventListener('pointermove', event => {
      if(!hover.matches || still.matches || event.pointerType !== 'mouse' || flip.parentElement.getAnimations().length) return;
      const box = flip.getBoundingClientRect();
      flip.style.setProperty('--tilt-x', `${((event.clientY-box.top)/box.height-.5)*-3}deg`);
      flip.style.setProperty('--tilt-y', `${((event.clientX-box.left)/box.width-.5)*3}deg`);
    });
    flip.addEventListener('pointerleave', () => {flip.style.removeProperty('--tilt-x');flip.style.removeProperty('--tilt-y');});

    function renderCard(previousTotal) {
      const card = snapshot.cards.find(item => item.number === chosenCard) || snapshot.currentCard;
      chosenCard = card.number;
      picker.value = String(chosenCard);
      get('rc-card-counter').textContent = `CARD ${pad(chosenCard)} / ${pad(snapshot.currentCard.number)}`;
      get('rc-page-name').textContent = snapshot.member.name;
      get('rc-page-number').textContent = `${snapshot.member.number} / CARD ${pad(chosenCard)}`;
      if (gift) {
        const firstName = snapshot.member.name.trim().split(/\s+/)[0];
        giftSequence.setName(firstName);
        get('rc-gift-salutation').textContent = firstName ? `Dear ${firstName},` : 'Dear film friend,';
        get('rc-present-note').hidden = !snapshot.rewards.some(item=>item.christmasGift && item.status==='ready');
      }
      get('rc-cover-card').textContent = pad(chosenCard);
      const issued = cardDate(card.issuedAt);
      get('rc-cover-day').textContent = issued?.day || '';
      get('rc-cover-month').textContent = issued?.month || '';
      get('rc-cover-year').textContent = issued?.year || '';
      get('rc-cover-date').hidden = !card.issuedAt;
      get('rc-cover-name').textContent = snapshot.member.name;
      get('rc-cover-name').className = snapshot.member.name.length > 32 ? 'is-very-long' : snapshot.member.name.length > 22 ? 'is-long' : '';
      get('rc-cover-number').textContent = snapshot.member.number;
      get('rc-cover-issued-number').textContent = snapshot.member.number;
      get('rc-progress-text').textContent = `${card.stamps} / 10 STAMPS  ·  ${snapshot.completedCards} ${snapshot.completedCards === 1 ? 'CARD' : 'CARDS'} COMPLETED`;
      get('rc-film-count').textContent = `${card.stamps} / 10`;
      const frames = Array.from({length:10},(_,i) => {
        const frame=node('span',i<card.stamps?'is-filled':'',String(i+1).padStart(2,'0'));
        if(i===4 || i===9)frame.append(node('b','','\u2733'));
        return frame;
      });
      get('rc-film-strip').replaceChildren(...frames);
      const left = (card.stamps<5?5:10)-card.stamps;
      get('rc-story').textContent = left ? `${left} MORE ${left===1?'ROLL':'ROLLS'} TO YOUR NEXT FREE C-41.` : 'FULL CARD. KEEP SHOOTING.';

      const stamps = document.createDocumentFragment();
      const newInks = [];
      for(let index = 1; index <= 10; index++) {
        const slot = node('span','rc-stamp-slot');
        if(index <= card.stamps) {
          const variant = stableInk(snapshot.member.number, chosenCard, index);
          const ink = node('span',`rc-ink${index === 5 || index === 10 ? ' is-milestone' : ''}`);
          ink.style.setProperty('--ink-x',variant.x);
          ink.style.setProperty('--ink-y',variant.y);
          ink.style.setProperty('--ink-rotation',variant.tilt);
          ink.style.setProperty('--ink-pressure',variant.pressure);
          ink.style.setProperty('--ink-opacity',variant.opacity);
          ink.style.setProperty('--grain-position',variant.grain);
          const globalIndex = (chosenCard-1)*10 + index;
          if(previousTotal != null && globalIndex > previousTotal && globalIndex <= snapshot.totalStamps) newInks.push(ink);
          const image = node('img');image.src = `${assetBase}stamp.png`;image.alt = '';
          ink.append(image);slot.append(ink);
          const reward = snapshot.rewards.find(item => !item.paperCardNumber && item.cardNumber === chosenCard && item.atStamp === index);
          if(reward && ['used','expired'].includes(reward.status)) slot.append(node('span',`rc-ink-status is-${reward.status}`,reward.status.toUpperCase()));
        }
        stamps.append(slot);
      }
      if(card.stamps < 10) {
        const marker = node('span','rc-next-stamp');
        marker.dataset.slot = card.stamps+1;
        marker.dataset.column = card.stamps%5+1;
        marker.dataset.row = card.stamps<5?'1':'2';
        marker.append(node('span','','next'),node('span','','stamp'));
        stamps.append(marker);
      }
      get('rc-stamps').replaceChildren(stamps);
      turn(flip.classList.contains('is-back'),false);
      return newInks;
    }

    picker.addEventListener('change', () => {chosenCard=Number(picker.value);turn(false,false);renderCard();});

    function update(next, options = {}) {
      const old = snapshot;
      const oldTotal = old?.totalStamps;
      const savedCard = old?.cards.find(card => card.number === chosenCard);
      const wasBack = flip.classList.contains('is-back');
      snapshot = next;
      stale = false;
      if(!old || options.resetCard || chosenCard > next.currentCard.number || next.totalStamps !== old.totalStamps) chosenCard = displayCard(next);
      get('rc-total-stamps').textContent = next.totalStamps;
      get('rc-total-cards').textContent = next.completedCards;
      get('rc-total-ready').textContent = next.availableRewards;
      picker.replaceChildren(...next.cards.map(card => {const option=node('option','',`Card ${pad(card.number)}`);option.value=card.number;return option;}));
      const nextCard = next.cards.find(card => card.number === chosenCard);
      const gained = old && next.totalStamps > old.totalStamps;
      const cardChanged = !old || options.resetCard || gained || JSON.stringify(savedCard)!==JSON.stringify(nextCard)
        || old.member.name!==next.member.name || old.completedCards!==next.completedCards || JSON.stringify(old.rewards)!==JSON.stringify(next.rewards);
      if(cardChanged) {
        const newInks = renderCard(oldTotal);
        if(gained) {turn(true,false);playInk(newInks,wasBack?50:640);}
      } else picker.value=String(chosenCard);
      const ready = next.rewards.filter(reward => reward.status === 'ready');
      get('rc-ready-count').textContent = `${ready.length} READY`;
      const history = next.rewards.filter(reward => reward.status !== 'ready');
      syncTickets(get('rc-ready-list'),ready.length ? ready.map(reward => ticket(reward)) : [node('p','rc-no-reward','Your next C-41 reward is waiting at stamp 5 or 10.')]);
      syncTickets(get('rc-history-list'),history.map(reward => ticket(reward)));
      if(coupon.open) syncCoupon();
      get('rc-history').hidden = history.length === 0;
      get('rc-history-label').textContent = `VOUCHER HISTORY (${history.length})`;
      if (!old && giftSequence) requestAnimationFrame(() => {
        if (reveal.isConnected && !root.hidden) giftSequence.show(next.member.number);
      });
    }
    return {update,turn,markStale() {
      stale = true;
      if(coupon.open) syncCoupon();
    }};
  }
  window.RollCallExperience = {create};
}());
