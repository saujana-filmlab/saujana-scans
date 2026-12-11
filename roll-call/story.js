(() => {
  const assets = new URL('assets/', document.currentScript.src);
  const holidayLines = ['Silent night. Loud shutter.','Naughty list. Nice negs.','All I want is 35mm.','Dear Santa: fridge space.'];
  const images = new Map();
  const width = 1080, height = 1920;

  function image(file) {
    if (!images.has(file)) {
      const img = new Image();
      img.src = new URL(file,assets).href;
      images.set(file,img.decode().then(() => img).catch(error => {
        images.delete(file);
        throw error;
      }));
    }
    return images.get(file);
  }

  function canvas(w,h) {
    return Object.assign(document.createElement('canvas'),{width:w,height:h});
  }

  function tinted(source,color,ink = false) {
    const layer = canvas(source.width,source.height);
    const ctx = layer.getContext('2d');
    ctx.drawImage(source,0,0);
    if (ink) {
      const pixels = ctx.getImageData(0,0,layer.width,layer.height);
      for (let i=0;i<pixels.data.length;i+=4) {
        const luminance = Math.max(pixels.data[i],pixels.data[i+1],pixels.data[i+2]);
        pixels.data[i+3] *= 1-luminance/255;
      }
      ctx.putImageData(pixels,0,0);
    }
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(0,0,layer.width,layer.height);
    return layer;
  }

  function text(ctx,value,x,y,font,color,maxWidth = 872) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textBaseline = 'top';
    ctx.fillText(value,x,y,maxWidth);
  }

  function sheet(ctx,x,y,w,h,angle,draw) {
    ctx.save();
    ctx.translate(x+w/2,y+h/2);
    ctx.rotate(angle*Math.PI/180);
    ctx.translate(-w/2,-h/2);
    draw(w,h);
    ctx.restore();
  }

  function paperShadow(ctx,w,h,rim,edge,shadow) {
    ctx.save();
    ctx.shadowColor = shadow;
    ctx.shadowOffsetX = 20;
    ctx.shadowOffsetY = 30;
    ctx.shadowBlur = 44;
    ctx.fillStyle = edge;
    ctx.fillRect(3,5,w,h);
    ctx.restore();
    ctx.fillStyle = rim;
    ctx.fillRect(1,2,w,h);
  }

  let texture;
  function surface(ctx,christmas) {
    ctx.fillStyle = christmas ? '#12251c' : '#1c1310';
    ctx.fillRect(0,0,width,height);
    ctx.save();
    ctx.scale(.81,1);
    const pool = ctx.createRadialGradient(350,730,0,350,730,1080);
    pool.addColorStop(0,christmas ? '#46624c' : '#614032');
    pool.addColorStop(1,'transparent');
    ctx.fillStyle = pool;
    ctx.fillRect(0,0,width/.81,height);
    ctx.restore();
    if (!texture) {
      texture = canvas(384,384);
      const grain = texture.getContext('2d');
      const pixels = grain.createImageData(384,384);
      let seed = 31;
      for (let i=0;i<pixels.data.length;i+=4) {
        seed = (Math.imul(seed,1664525)+1013904223)>>>0;
        pixels.data[i] = pixels.data[i+1] = pixels.data[i+2] = seed>>>24;
        pixels.data[i+3] = 22;
      }
      grain.putImageData(pixels,0,0);
    }
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = ctx.createPattern(texture,'repeat');
    ctx.fillRect(0,0,width,height);
    ctx.restore();
  }

  function sleeve(ctx,pattern,wordmark,firstName) {
    sheet(ctx,403,537,516,756,8,(w,h) => {
      paperShadow(ctx,w,h,'#74856b','#162d23','#08160f9c');
      ctx.fillStyle = '#284a37';
      ctx.fillRect(0,0,w,h);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0,0,w,h);
      ctx.clip();
      ctx.globalAlpha = .62;
      const art = tinted(pattern,'#acc3a4');
      const tileHeight = 414*art.height/art.width;
      for (let x=-68;x<w;x+=414) for (let y=-28;y<h;y+=tileHeight) ctx.drawImage(art,x,y,414,tileHeight);
      ctx.restore();
      ctx.fillStyle = '#f0e4c4';
      ctx.fillRect(0,242,w,166);
      ctx.fillStyle = '#cdb985';
      ctx.fillRect(0,242,w,2);
      ctx.fillRect(0,406,w,2);
      const logo = tinted(wordmark,'#263e2f');
      ctx.drawImage(logo,352,282,116,116*logo.height/logo.width);
      ctx.fillStyle = '#9a9273';
      ctx.fillRect(352,327,144,1);
      text(ctx,firstName ? `To ${firstName}` : 'For you',352,337,'700 36px Caveat','#263e2f',142);
    });
  }

  function paper(ctx,art,stamp,christmas,inks) {
    const w = christmas ? 625 : 638;
    sheet(ctx,christmas?134:219,christmas?367:355,w,w*2000/1223,christmas?-2.4:-3.4,(w,h) => {
      paperShadow(ctx,w,h,'#d2c6ac','#8a775e','#100a06c7');
      ctx.drawImage(art,0,0,w,h);
      const regular = tinted(stamp,'#e2496b',true);
      const milestone = tinted(stamp,'#376b9f',true);
      const sw = w*.164, sh = sw*243/206;
      ctx.globalCompositeOperation = 'multiply';
      inks.forEach((ink,i) => {
        const fifth = (i+1)%5 === 0;
        const x = w*(.126+.194*(i%5)) + sw*parseFloat(ink.x)/100;
        const y = h*(i<5?.285:.58) + sh*parseFloat(ink.y)/100;
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(parseFloat(ink.tilt)*Math.PI/180);
        ctx.scale(Number(ink.pressure),Number(ink.pressure));
        ctx.globalAlpha = Number(ink.opacity);
        ctx.drawImage(fifth?milestone:regular,-sw/2,-sh/2,sw,sh);
        ctx.restore();
      });
      ctx.globalCompositeOperation = 'source-over';
    });
  }

  async function render({christmas,firstName,number,stamps,totalStamps,captionIndex,inks}) {
    const fonts = ['700 25px "Courier Prime"','900 62px Archivo','700 50px Caveat'];
    const files = ['roll-call-back.png','stamp.png',...(christmas?['saujana-christmas-rollo-neggie-tile.webp','christmas-gift-wordmark.png']:[])];
    const [[art,stamp,pattern,wordmark]] = await Promise.all([
      Promise.all(files.map(image)),Promise.all(fonts.map(font=>document.fonts.load(font,firstName||'Roll Call')))
    ]);
    const story = canvas(width,height);
    story.setAttribute('role','img');
    story.setAttribute('aria-label',`Roll Call card ${number}, ${stamps} of 10 stamps`);
    const ctx = story.getContext('2d');
    surface(ctx,christmas);
    const gold = christmas?'#efda9f':'#ff885b';
    const cream = christmas?'#f6eedb':'#f7e5c9';
    const rail = christmas?'#abbe8a66':'#a873565e';
    const mono = '700 25px "Courier Prime",monospace';
    text(ctx,'SAUJANA FILM LAB BALI',104,235,mono,gold);
    ctx.textAlign = 'right';
    text(ctx,'CANGGU FILM CLUB',976,235,mono,gold);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0f0b098c';
    for(let x=104;x<976;x+=43) ctx.fillRect(x,288,Math.min(25,976-x),17);
    ctx.fillStyle = rail;
    ctx.fillRect(104,288,872,1);
    ctx.fillRect(104,304,872,1);
    if(christmas) sleeve(ctx,pattern,wordmark,firstName);
    paper(ctx,art,stamp,christmas,inks);
    ctx.fillStyle = rail;
    ctx.fillRect(104,1524,872,1);
    if (christmas) {
      text(ctx,'HAPPY HOLIDAYS',104,1546,mono,gold);
      const line = holidayLines[captionIndex % holidayLines.length];
      text(ctx,line.toUpperCase(),104,1593,'900 49px Archivo,Arial,sans-serif',cream);
    } else {
      text(ctx,firstName ? `Hey, ${firstName}` : 'Hey, film friend',104,1546,'700 50px Caveat,cursive',gold);
      text(ctx,'\u201cJUST ONE ROLL,\u201d I SAID.',104,1619,'900 62px Archivo,Arial,sans-serif',cream);
    }
    const progress = stamps === 10 ? `CARD ${number} COMPLETE / ${stamps} OF 10 STAMPS` : `${totalStamps} ROLLS STAMPED / CARD ${number}: ${stamps} OF 10`;
    text(ctx,progress,104,christmas?1659:1698,mono,cream);
    const blob = await new Promise((resolve,reject)=>story.toBlob(value=>value?resolve(value):reject(Error('PNG unavailable')),'image/png'));
    return {story,blob};
  }

  function attach(dialog,trigger,getCard) {
    const mount = dialog.querySelector('.rc-story-preview');
    const status = dialog.querySelector('.rc-story-status');
    const share = dialog.querySelector('.rc-story-share');
    const download = dialog.querySelector('.rc-story-download');
    const retry = dialog.querySelector('.rc-story-retry');
    const name = 'roll-call-story.png';
    let file,url,revision=0;
    const reset = () => {
      revision++;
      if (url) URL.revokeObjectURL(url);
      file = url = null;
      mount.replaceChildren();
      mount.setAttribute('aria-busy','false');
      download.hidden = share.hidden = retry.hidden = true;
      download.removeAttribute('href');
    };
    async function prepare() {
      reset();
      const current = revision;
      status.textContent = 'Preparing your Story…';
      mount.setAttribute('aria-busy','true');
      try {
        const {story,blob} = await render(getCard());
        if (current !== revision || !dialog.open || !dialog.isConnected) return;
        mount.replaceChildren(story);
        url = URL.createObjectURL(blob);
        download.href = url;
        download.download = name;
        download.hidden = false;
        file = new File([blob],name,{type:'image/png'});
        try { share.hidden = !(navigator.share && navigator.canShare?.({files:[file]})); } catch {}
        status.textContent = '';
      } catch {
        if (current === revision) {
          status.textContent = 'Could not make the Story image.';
          retry.hidden = false;
        }
      } finally {
        if (current === revision) mount.setAttribute('aria-busy','false');
      }
    }
    trigger.addEventListener('click',()=>{dialog.showModal();prepare();});
    dialog.querySelector('.rc-story-close').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('close',reset);
    retry.addEventListener('click',prepare);
    share.addEventListener('click',async()=>{
      if (!file) return;
      try { await navigator.share({files:[file]}); }
      catch(error) {
        if (error.name !== 'AbortError' && dialog.open) status.textContent = 'Could not open sharing. Save the image instead.';
      }
    });
  }

  window.RollCallStory = {attach};
})();
