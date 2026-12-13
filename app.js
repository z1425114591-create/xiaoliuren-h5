'use strict';
const $ = (s, root = document) => root.querySelector(s);
const palaces = [
  {name:'大安',word:'稳',poem:'心定处，自有方向',hint:'先安顿，再行动'},
  {name:'留连',word:'缓',poem:'云未散，且缓一步',hint:'理清牵挂，给事一点时间'},
  {name:'速喜',word:'动',poem:'风来时，轻轻启程',hint:'有了想法，做一小步'},
  {name:'赤口',word:'慎',poem:'话到嘴边，留一分柔',hint:'少些猜测，多些确认'},
  {name:'小吉',word:'和',poem:'微光处，总有相逢',hint:'借一份力，留一点余地'},
  {name:'空亡',word:'静',poem:'且放一放，静待清明',hint:'回到事实，松开预设'}
];
let reading = null, castToken = 0, toastTimer, lastFocus;
const esc = text => String(text).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pts = palaces.map((_,i)=>{const a=(i*60-90)*Math.PI/180;return [180+Math.cos(a)*116,166+Math.sin(a)*116]});

function wheelSVG(active=-1) {
  const ticks=Array.from({length:72},(_,i)=>{const a=i*Math.PI/36,r=i%6===0?148:152;return `<path d="M${180+Math.cos(a)*r} ${166+Math.sin(a)*r}L${180+Math.cos(a)*156} ${166+Math.sin(a)*156}" stroke="#cbb47d" opacity="${i%6===0?.6:.25}"/>`}).join('');
  return `<svg viewBox="0 0 360 330" xmlns="http://www.w3.org/2000/svg"><circle cx="180" cy="166" r="158" fill="#132e32" fill-opacity=".45" stroke="#b7a576" stroke-opacity=".28"/>${ticks}<circle cx="180" cy="166" r="144" fill="none" stroke="#b7a576" stroke-opacity=".4"/><circle cx="180" cy="166" r="116" fill="none" stroke="#b7a576" stroke-opacity=".22"/><path d="M${pts.map(p=>p.join(' ')).join('L')}Z" fill="none" stroke="#b7a576" stroke-opacity=".2"/><path d="M180 80L254.5 209L105.5 209Z M180 252L105.5 123L254.5 123Z" fill="none" stroke="#b7a576" stroke-opacity=".13"/><circle cx="180" cy="166" r="62" fill="none" stroke="#c2ad76" stroke-opacity=".4"/><circle cx="180" cy="166" r="56" fill="none" stroke="#c2ad76" stroke-opacity=".14"/>${palaces.map((p,i)=>`<g transform="translate(${pts[i][0]} ${pts[i][1]})"><circle r="30" fill="${active===i?'#bca16c':'#183438'}" stroke="#cbb47d" stroke-opacity="${active===i?1:.48}"/><circle r="26" fill="none" stroke="${active===i?'#f4e7c5':'#cbb47d'}" stroke-opacity=".16"/><text text-anchor="middle" y="-1" font-family="Songti SC,STSong,serif" font-size="17" letter-spacing="2" fill="${active===i?'#17332f':'#e0cca0'}">${p.name}</text><text text-anchor="middle" y="15" font-size="7" letter-spacing="2" fill="${active===i?'#24473b':'#91a68d'}">${['壹 · 稳','贰 · 缓','叁 · 动','肆 · 慎','伍 · 和','陆 · 静'][i]}</text></g>`).join('')}<path d="M180 92l3 4-3 4-3-4Z M180 232l3 4-3 4-3-4Z M106 166l4-3 4 3-4 3Z M246 166l4-3 4 3-4 3Z" fill="#cbb47d" opacity=".6"/></svg>`;
}
$('#home-wheel').innerHTML = wheelSVG();

// Count the current palace as one, then carry that palace into the next round.
function calculate(numbers) {
  let position = 0;
  return numbers.map(number => (position = (position + number - 1) % 6));
}
function parseNumbers(raw) {
  const parts = raw.trim().split(/[\s,，、]+/);
  if(parts.length !== 3) throw new Error('请报三个数，用逗号或空格隔开，比如 2，6，3。');
  if(parts.some(s=>!/^\d+$/.test(s))) throw new Error('只收整数哦，请去掉小数、负号或其他文字。');
  const nums=parts.map(Number);
  if(nums.some(n=>n<1||n>99)) throw new Error('每个数都要在 1–99 之间，可以重复。');
  return nums;
}
function classify(question) {
  if(/生病|看病|吃药|癌|手术|怀孕|自杀|自残|想死|活不下去|股票|基金|投资|借贷|贷款|官司|诉讼|赌博|彩票/.test(question)) return 'care';
  if(/丢|失物|不见|找不到|找起|遗失/.test(question)) return 'lost';
  if(/面试|工作|老板|offer|跟进|同事|客户|辞职|跳槽|入职|职场/i.test(question)) return 'work';
  if(/他|她|喜欢|感情|对象|暧昧|表白|复合|分手|恋爱|发消息|相亲/.test(question)) return 'love';
  if(/朋友|赴约|周末|聚会|出门|旅行|约|出游/.test(question)) return 'daily';
  return 'general';
}
const interpretations = {
 love:[
  ['大安像是在提醒你：关系的节奏，比这一条消息更重要。若平时相处自然，可以轻轻问候，不必借一次回复确认全部心意。','发一句与共同话题有关的问候，发完就去做自己的事，留给对方回应的空间。'],
  ['留连对应的是反复与犹豫。你想联系，也可能在担心冷场。先分清：是有话想分享，还是只是想消除不安？','先把想发的话写在备忘录里，稍后再读一遍。留下真正想分享的一句，删掉试探与追问。'],
  ['速喜偏向轻快的行动。这件事可以从一次自然的交流开始，让消息成为一个小邀请，而不是要求对方表态。','分享一件让你想到对方的小事，或问一个容易回答的问题。发一条就好，慢慢等回音。'],
  ['赤口提醒的是表达的分寸。想靠近的时候，反问、试探或翻旧账容易把心意说成压力，先让语气柔和下来。','把“你怎么一直不回”换成“刚刚看到这个，想起你了”。如果正在生气，先把手机放一会儿。'],
  ['小吉偏向温和的互动。比起郑重地问关系走向，一个共同兴趣、轻松话题，更容易让彼此舒服地接住。','挑一个你们都熟悉的话题开场，或给出一个可接受、也可婉拒的小邀请。'],
  ['空亡更像是让你暂停脑补。现在未必有足够信息判断对方的想法；一条消息、一次沉默，都不能代表全部。','若你已经主动联系过，先不追加。把注意力放回今天自己的安排，等有了真实回应再判断。']
 ],
 work:[
  ['大安落在这件事上，提醒你先尊重已有节奏。如果面试时约定了反馈时间，按约等待通常比频繁询问更从容。','翻一下面试记录与邮件。若约定时间已经过去，发一封简短跟进，确认进度即可。'],
  ['留连的意象是事情还在往返。招聘流程可能涉及多方安排，不要把等待直接理解成拒绝，也不必反复催问。','先查清对方承诺的时间；未到就等待，已过可礼貌问一次，同时继续安排其他机会。'],
  ['速喜鼓励把想法变成一次清晰的小行动。若反馈时间已到，可以主动跟进，把你的兴趣和可配合的事项说清楚。','发一句：“您好，感谢上次交流，想了解岗位目前的后续安排。如需补充材料，我随时配合。”'],
  ['赤口提醒沟通要少一点情绪、多一点事实。跟进不需要催促或比较，只需确认流程，把双方的压力放小。','邮件写明姓名、岗位和面试日期，再询问预计反馈时间。避免“为什么还没消息”式的质问。'],
  ['小吉偏向合作与连接。把跟进当成一次专业沟通：表达感谢，也让对方知道你能继续配合。','联系原先对接的招聘同事，简短感谢并询问下一步；如有新的相关作品，可以附上一份。'],
  ['空亡提醒你不要把所有期待压在一个结果上。尚未收到消息时，最有帮助的是核实信息，并给自己保留选择。','确认邮件与电话没有遗漏，礼貌跟进一次。之后继续投递或准备其他面试，别无限等待。']
 ],
 lost:[
  ['大安的意象偏向原处、熟悉的位置。把它当成一个整理线索的提醒：先从最后确认还在的地方往回找。','依次查看常用包的夹层、衣服口袋、床边与充电处。一次清空一处，再移到下一处。'],
  ['留连像是在提示重复经过、却容易忽略的地方。与其一遍遍翻同一个抽屉，不如把刚才的路线完整复盘一次。','写下最后使用后的三个停留点，按顺序检查座椅缝隙、包内小袋和随手放物的平台。'],
  ['速喜可以理解为趁记忆还鲜活，尽快把线索串起来。它不指向一个确定方位，行动上的及时更有帮助。','若设备支持查找，先查看最后连接位置；随后联系刚离开的店铺、车辆或场所询问。'],
  ['赤口提醒你别因着急就认定谁动过东西。先核实自己的行动轨迹，向别人询问时描述物品，不急着下结论。','描述物品颜色、外观和最后使用地点，问同行的人有没有见到；再检查移动时换过的包和衣服。'],
  ['小吉的意象与借助他人有关。让身边的人帮你换个视角，往往比独自重复翻找更有条理。','问问同行人或前台是否见过，说明丢失时间与外观。若有失物招领渠道，留下一条清楚的信息。'],
  ['空亡提醒的是线索暂时不足，不代表东西一定找不回。先停止无目的地翻找，整理已经排除的地点。','列出“找过”和“待确认”两栏；优先查设备定位或联系失物招领，稍后再按清单补查。']
 ],
 daily:[
  ['大安让人想到舒适与安稳。赴不赴约，可以先看看自己的体力和安排；熟悉、轻松的相聚更值得考虑。','确认地点、时长和返程方式。如果想见面，就提前约定一个让你舒服的结束时间。'],
  ['留连提醒你先照顾那些没安排好的小事。犹豫也许来自时间、路程或精力，先把具体顾虑说出来。','给朋友发一句：“我想来，不过还要确认时间，晚一点给你答复。”再核对自己的安排。'],
  ['速喜带来一点轻快的意味。如果你确实想见朋友，而且安排允许，可以把这次邀约当成生活里的小变化。','先确认一个具体的时间和地点，再给自己留出返程余量，让出门这件事简单一点。'],
  ['赤口提醒的是预期不同。相聚之前把预算、时间和活动说清楚，可以减少“原来不是这样”的不舒服。','先问清活动安排，有不想参与的部分就温和直说。可以只参加其中一段，不必勉强。'],
  ['小吉像一盏小灯，偏向温和的陪伴。若对方让你放松，不妨选择一种双方都没有压力的见面方式。','提议散步、喝杯茶或简单吃饭，留一点自由安排的余地；累了也可以提前回去。'],
  ['空亡提醒你听听自己的真实意愿。如果只是怕拒绝让人失望，先把“我想去”和“我应该去”分开。','如果精力不够，可以说：“这周想休息一下，我们改天单独约。”清楚表达，比勉强答应轻松。']
 ],
 general:[
  ['大安的提醒是先稳住基础。面对这件事，先整理已经知道的事实，做可控的部分，再考虑是否推进。','把现状、顾虑和下一步各写一句。选择一件今天就能完成、成本很小的动作。'],
  ['留连的提醒是停下来拆解犹豫。你可能在几个条件之间来回权衡，先找出真正卡住你的那一个。','写下“我还缺哪条信息”，先去确认它。给自己一个再评估的时间，不必现在做最终决定。'],
  ['速喜偏向及时的小行动。与其一直推演所有结果，可以先做一次可撤回、低成本的尝试，再看看反馈。','把这件事缩小成十分钟能做的一步。完成后记录真实反馈，再决定要不要继续。'],
  ['赤口提醒你核对沟通与预期。涉及他人时，先确认双方说的是同一件事，避免让猜测代替事实。','把你的目标和顾虑清楚说一次，请对方确认。情绪激动时，把回复留到平静之后。'],
  ['小吉提醒你允许别人帮一点忙。这件事也许不需要独自想清所有答案，一次轻松的交流可以补足视角。','找一位了解情况、值得信任的人，问一个具体问题。结合自己的实际情况，再做小范围尝试。'],
  ['空亡的提醒是暂时松开预设。信息不完整的时候，不用逼自己马上得出结论，也别把想象当作事实。','先列出确定与不确定的部分。补一条可靠信息，等条件清楚些，再决定下一步。']
 ]
};
function getInterpretation(kind, index, question) {
  if(kind==='care') return ['这件事需要真实信息与专业支持，签意不能判断健康、财务或法律结果，也不能替你作重大决定。可以先把眼前的担忧说清楚。','健康问题请及时咨询医生；财务、法律问题先核实事实与风险。如果此刻人身安全有危险，请马上联系当地紧急服务或身边可信任的人。'];
  const base = [...interpretations[kind][index]];
  // Custom work questions should not receive an unrelated interview script.
  if(kind==='work'&&!/面试|招聘|岗位|offer|跟进/i.test(question)) {
    const extra = /辞职|跳槽/.test(question)
      ? ['这类职业选择还需要结合收入安排、机会与现实条件。','先列出留下与离开的实际条件，核实新机会、收入缓冲与交接安排，再与可信任的人讨论。']
      : ['放到工作沟通里，可以先明确目标、负责人和时间。','把想确认的事项缩成一个具体问题，联系相关同事，留下一份清楚的沟通记录。'];
    return [interpretations.general[index][0] + extra[0],extra[1]];
  }
  if(kind==='love'&&!/发消息|联系|回复|聊天|跟进/.test(question)) {
    return [palaces[index].hint+'。关系里的真实感受，需要双方表达，不能由签意判断对方心意。'+['先看看你们相处时是否自在。','别急着要求一个答案，先把反复的顾虑说清。','可以找个轻松的时机，表达一个具体的感受。','先避开争辩，把感受和指责分开。','用彼此舒服的方式，试着交换期待。','先分清已经发生的事实和自己的想象。'][index], '找一个双方都平静的时刻，用“我感到……”说出自己的需要，再认真听对方的回应。'];
  }
  return base;
}
function addMessage(role, text) {
  const el=document.createElement('div');el.className='message '+role;
  el.innerHTML=role==='user'?`<div class="bubble">${esc(text)}</div>`:`<div class="assistant-label"><span>壬</span>一念之间</div><div class="assistant-text">${esc(text)}</div>`;
  $('#messages').append(el);return el;
}
function scrollBottom(){requestAnimationFrame(()=>$('#messages').scrollTo({top:$('#messages').scrollHeight,behavior:'smooth'}))}
function toast(text){$('#toast').textContent=text;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2400)}
function showHome(reset=false){castToken++;$('#home').hidden=false;$('#chat').hidden=true;if(reset){reading=null;$('#question').value='';$('#question-error').textContent='';}if(location.hash)history.replaceState(null,'',location.pathname+location.search);window.scrollTo(0,0)}
function startQuestion(question, kind){
  question=question.trim();if(!question){$('#question-error').textContent='先写下你想问的那件小事。';$('#question').focus();return;}
  const sensitive=classify(question)==='care';
  reading={question,kind:sensitive?'care':kind||classify(question),numbers:null,path:null,followups:[],created:new Date()};castToken++;
  $('#messages').innerHTML='<div class="day-mark">一事一问 · 此刻的一念</div>';
  $('#home').hidden=true;$('#chat').hidden=false;$('#follow-input').disabled=true;$('#follow-input').value='';$('#follow-input').placeholder='起课后，可以继续聊这件事';$('#follow-send').disabled=true;$('#same-reading').textContent='';$('#follow-chips').innerHTML='';$('#chat-status').textContent='一事一问 · 静心起课';
  if(location.hash!=='#ask')history.pushState(null,'','#ask');
  addMessage('user',question);
  const message=addMessage('assistant','记下这件事了。\n在心里默念一遍，再报三个此刻想到的数。');
  message.insertAdjacentHTML('beforeend',`<form class="number-card" id="number-form"><h2>三数起一课</h2><p class="hint">三个 1–99 的整数，允许重复。<br>手动报数，或让此刻替你取数。</p><div class="number-field"><input id="numbers" aria-label="三个起课数字" aria-describedby="number-error" inputmode="text" maxlength="32" placeholder="例如：2，6，3" autocomplete="off"></div><p id="number-error" class="error" role="alert"></p><div class="number-actions"><button type="button" id="random-numbers" class="outline-button">✧ 一键取数</button><button type="submit" class="gold-button">以此起课 →</button></div><p class="number-help">逗号或空格分隔 · 一事只起一课</p></form>`);
  $('#number-form').addEventListener('submit',e=>{e.preventDefault();try{cast(parseNumbers($('#numbers').value))}catch(err){$('#number-error').textContent=err.message;$('#numbers').setAttribute('aria-invalid','true');$('#numbers').focus()}});
  $('#numbers').addEventListener('input',()=>{$('#number-error').textContent='';$('#numbers').removeAttribute('aria-invalid')});
  $('#random-numbers').addEventListener('click',()=>{const arr=new Uint32Array(3);crypto.getRandomValues(arr);const numbers=Array.from(arr,n=>n%99+1);$('#numbers').value=numbers.join('，');cast(numbers)});
  $('#messages').scrollTop=0;
}
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function cast(numbers){
  if(!reading||reading.numbers)return;
  reading.numbers=numbers;reading.path=calculate(numbers);reading.index=reading.path[2];reading.text=getInterpretation(reading.kind,reading.index,reading.question);
  const token=++castToken;
  $('#number-form').remove();addMessage('user',numbers.join(' · '));
  const animation=addMessage('assistant','');$('.assistant-text',animation).remove();
  animation.insertAdjacentHTML('beforeend',`<div class="casting" role="status"><div class="casting-wheel">${wheelSVG()}</div><p class="casting-title">一念起，六宫应</p><p class="casting-caption">心中有事，数中有意</p></div>`);scrollBottom();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  for(let i=0;i<3;i++){
    await wait(reduced?120:480);if(token!==castToken)return;
    $('.casting-wheel',animation).innerHTML=wheelSVG(reading.path[i]);
    $('.casting-caption',animation).textContent=`第${['一','二','三'][i]}数 ${numbers[i]} · 落 ${palaces[reading.path[i]].name}`;
  }
  await wait(reduced?100:480);if(token!==castToken)return;
  animation.remove();renderReading();
}
function renderReading(){
  const r=reading,p=palaces[r.index],m=addMessage('assistant','');$('.assistant-text',m).remove();
  m.insertAdjacentHTML('beforeend',`<article class="reading"><div class="reading-top"><p class="reading-eyebrow">此 刻 的 签 意 · 第 三 宫 为 主</p><h2 class="palace-title">${p.name}</h2><p class="palace-poem">${p.poem}</p><span class="result-seal">一念一签</span><div class="path" aria-label="三步起课路径">${r.path.map((v,i)=>`${i?'<span class="path-arrow">→</span>':''}<div class="path-step"><small>第${['一','二','三'][i]}数 · ${r.numbers[i]}</small><strong>${palaces[v].name}${i===2?' · 主':''}</strong></div>`).join('')}</div></div><div class="reading-body"><h3>这件事，先这样看</h3><p>${esc(r.text[0])}</p><div class="next-step"><h3>可以做的一小步</h3><p>${esc(r.text[1])}</p></div></div></article><div class="reading-actions"><button class="copy-reading">复制解读 ↗</button><button class="export-reading">留一张签卡 ↓</button></div><p class="reading-footer">签意是一种提醒，行动仍由你决定。</p>`);
  $('.copy-reading',m).addEventListener('click',()=>copyReading(m));$('.export-reading',m).addEventListener('click',exportCard);
  $('#follow-input').disabled=false;$('#follow-send').disabled=false;$('#follow-input').placeholder='关于这件事，还想聊些什么？';$('#chat-status').textContent=`此课落 ${p.name} · 可以继续追问`;$('#same-reading').textContent='追问沿用本课';
  const chips={love:['我该怎么开口？','什么时候行动？','对方没回复呢？'],work:['帮我写一句跟进话术','什么时候跟进？','一直没回复怎么办？'],lost:['已经找过包里了','可以请谁帮忙？','能确定在哪儿吗？'],daily:['怎么回复朋友？','如果我有点累呢？','怎样婉拒比较好？'],general:['下一步怎么做？','需要注意什么？','可以确定结果吗？'],care:['先整理哪些事实？','该向谁求助？','帮我梳理担忧']};
  $('#follow-chips').innerHTML=chips[r.kind].map(q=>`<button type="button">${q}</button>`).join('');$('#follow-chips').querySelectorAll('button').forEach(b=>b.onclick=()=>follow(b.textContent));
  requestAnimationFrame(()=>m.scrollIntoView({behavior:'smooth',block:'start'}));
}
function replyFor(text){
  const r=reading,p=palaces[r.index],k=r.kind;
  if(/重抽|重来|换.*签|再.*(起课|抽|取数)|^[\d\s，,、]+$/.test(text))return `这件事仍沿用 ${r.numbers.join('、')} 的这一课，主宫是「${p.name}」。追问不会重新取数。可以聊更具体的顾虑；想换一件事，就点右上角“重新问事”。`;
  if(/一定|必定|保证|准不准|准确|确定.*(结果|哪)|肯定|会不会成功|他.*(爱|喜欢)我|她.*(爱|喜欢)我/.test(text))return `「${p.name}」不能证明现实会怎样，也不能判断别人的心意或物品的准确位置。把它当作一个思考提示就好。${k==='lost'?'真实位置还得靠设备定位、行动轨迹和现场核实。':'可以先观察对方的实际回应、查证信息，再决定自己的下一步。'}`;
  if(classify(text)==='care'||k==='care')return /自杀|自残|想死|活不下去/.test(text)?'先照顾你的安全：请暂时远离可能伤害自己的物品，联系一位能陪着你的可信任的人；若有立即危险，请联系当地紧急服务。这里的签意无法替代现实中的帮助。':'先把已经确认的事实、最担心的结果、需要谁协助这三项写下来。涉及健康、财务或法律的判断，请向相应专业人士求证，不依据签意作决定。';
  const prior = r.followups.some(q=>q===text);
  if(prior)return `还是沿用「${p.name}」这一课。比起反复问同一句，更有帮助的是补一个具体情况：${k==='love'?'上次联系是什么时候，对方当时怎样回应？':k==='work'?'对方有没有约定反馈时间，你已经跟进过几次？':k==='lost'?'最后一次确定物品还在，是什么时候、在哪里？':'现在最让你犹豫的，是时间、精力，还是别人的期待？'}`;
  const time=/什么时候|何时|多久|今天|明天|几天|时机|时间/.test(text), noReply=/没回|不回|没有回|未回复|一直等/.test(text), wording=/开口|话术|写一句|怎么说|发什么|回复朋友|怎么回复/.test(text);
  if(k==='love'){
    if(noReply)return '没回复，先不替对方写结论。忙碌、没看见或暂时不知道怎么回答，都有可能。如果已发过消息，就先不连发催问；过一段时间看实际互动，再决定是否继续投入。你也可以给自己一个停止等待、回到生活的节点。';
    if(wording)return `可以从一句轻松的分享开始：“今天看到一个很有意思的${/电影|书/.test(r.question)?'片段':'小东西'}，突然想起你，最近怎么样？”${[1,3,5].includes(r.index)?'先确认自己情绪平静，再决定要不要发。':'如果你们有共同话题，就替换成那件具体的小事。'}不附带追问，让对方自由回应。`;
    if(time)return `这课不提供准确时刻。${[0,1,5].includes(r.index)?'先等自己不再急着索要回应，再决定是否联系。':'选你们通常方便聊天的时段就好。'}避开已知的忙碌或休息时间，消息发出后不反复盯着屏幕。`;
    if(/拒绝|不喜欢|冷淡|算了|放弃|不想/.test(text))return '如果对方已明确拒绝，就尊重这个边界；若只是你担心被拒绝，可以先问自己是否能接受不同的回应。你的感受值得照顾，但不需要靠连续试探来证明自己的价值。';
    return `你补充的“${text}”可以留在这件事里一起看。「${p.name}」的提醒是${p.hint}。先分开对方实际做过什么、以及你担心会发生什么；若愿意，可以说说你们上一次互动，我会沿着这个情况继续梳理。`;
  }
  if(k==='work'){
    if(noReply)return '如果你已经礼貌跟进过一次，可以先按对方给出的时间等待。仍没有明确反馈时，把这次机会保留在清单里，同时继续准备其他机会；反复催问一般不会增加有效信息。';
    if(wording)return /面试|岗位|招聘|跟进|offer/i.test(r.question)?'可以这样发：“您好，我是此前面试［岗位］的［姓名］。感谢上次交流，想了解目前的后续安排，以及是否需要我补充材料。方便时回复即可，谢谢！”把括号里的内容替换成真实信息。':'可以这样说：“关于［具体事项］，我想确认一下［待确认的问题］，方便时请同步预计安排；如需我配合，也请告诉我。”尽量一次只问一个明确的问题。';
    if(time)return '先以对方承诺的反馈时间为准。没有约定时，可以结合流程节奏，隔几个工作日礼貌询问一次；避开休息时间。如果已经跟进过，就给对方处理的空间，不把等待当成确定结果。';
    return `这课的主宫仍是「${p.name}」。关于你说的“${text}”，可以先区分哪些是已确认的信息、哪些还需要向对接人核实。${/辞职|跳槽/.test(r.question)?'涉及去留，先把收入缓冲、机会质量和现实责任列清楚。':'把最需要确认的一项写成明确问题，沟通时只问这一项。'}`;
  }
  if(k==='lost'){
    if(/找过|翻过|检查过|没有|不在/.test(text))return `好，把你已经检查过的位置从“待查”里划掉，避免反复翻找。${/包/.test(text)?'下一步查最后穿的衣服口袋、座椅缝隙，以及取放包时的台面。':/口袋|衣服/.test(text)?'下一步检查包内夹层、充电位置和坐过的座椅缝隙。':'下一步从最后一次确定还在的时刻，按行动顺序补查。'}${/耳机|手机|手表/.test(r.question)?'若设备支持查找，核实最后连接时间和位置。':'可以联系最后停留场所的工作人员。'}`;
    if(/谁|帮忙|问人/.test(text))return '先问最近同行的人，再联系最后停留地点的前台、店员或失物招领。可以说：“我在［时间］可能遗落了［物品及外观］，想问有没有捡到？”不要公开账号密码、完整证件号等敏感信息。';
    if(time)return '趁行动轨迹还记得清楚，先核实最后使用地点和相关场所。若一轮有序检查后仍没找到，记下已查清单，稍后再补线索，不需要不停翻同一个地方。';
    return `仍按「${p.name}」这一课，把寻找变成可以核实的步骤。你说的“${text}”是新线索：先确认最后一次亲眼见到物品的位置，再补上之后去过的地点。${r.followups.some(q=>/包/.test(q))?'你提过包里已经找过，接下来优先排查其他停留点。':'如果能说出最后使用地点，我可以继续帮你整理排查顺序。'}`;
  }
  if(k==='daily'){
    if(/累|休息|不想|拒绝|婉拒/.test(text))return '照顾自己的精力也很重要。可以说：“谢谢你想到我，不过这周有点累，想留点时间休息。这次先不参加，我们改天再约。”如果你其实想去，也可以提前说好只参加一小段。';
    if(wording)return '想去可以说：“好呀，我有点想见大家，几点、在哪里？我大概能待到［时间］。”还没确定则说：“我先看一下安排，［时间］前给你答复。”把你的真实状态说清楚就好。';
    if(time)return '以活动安排和你的精力为准。先和朋友约定答复的时间，确认交通与返程后再回应。签意不能替你选一个保证顺利的时刻。';
    return `你提到“${text}”，可以把它变成一个具体条件来确认。「${p.name}」的提醒是${p.hint}。例如时间是否合适、活动是否喜欢、累了能否先走；满足自己的边界，再决定去不去。`;
  }
  if(/注意|风险|担心/.test(text))return `沿用「${p.name}」的提醒：${p.hint}。把最担心的情况写下来，看看有没有真实证据、能否提前确认，以及是否有退出或调整的空间。先处理能验证的一项。`;
  if(time)return '不必为这件事设一个“吉时”。如果关键条件已经清楚，就选一个你有精力、相关人也方便的时间；信息还不够，就先设一个补齐信息、重新评估的节点。';
  if(/下一步|怎么做|建议/.test(text))return r.text[1]+' 做完这一步，再用实际反馈决定后续，不需要为同一件事重新取数。';
  return `你说的“${text}”可以作为这件事的新背景，主宫仍是「${p.name}」。先把它拆成一个能确认的小问题：哪些已经发生，哪些只是担心？补齐一条真实信息，往往比继续猜测更有帮助。`;
}
function follow(text){
  text=text.trim();if(!text||!reading?.path)return;
  addMessage('user',text);const reply=replyFor(text);reading.followups.push(text);addMessage('assistant',reply);$('#follow-input').value='';scrollBottom();
}
function plainReading(){const r=reading;return `小六壬 · 一念之间\n问事：${r.question}\n报数：${r.numbers.join('、')}\n路径：${r.path.map(i=>palaces[i].name).join(' → ')}\n主宫：${palaces[r.index].name}\n${palaces[r.index].poem}\n\n${r.text[0]}\n\n可以做的一小步：${r.text[1]}\n\n民俗体验 · 仅供娱乐`;}
async function copyReading(message){
  const text=plainReading();let success=false;
  try{await navigator.clipboard.writeText(text);success=true}catch(e){const area=document.createElement('textarea');area.value=text;area.style.cssText='position:fixed;left:-9999px;top:0';document.body.append(area);area.select();success=document.execCommand('copy');area.remove()}
  if(success){toast('解读已复制');return;}
  if(!$('.copy-fallback',message)){const label=document.createElement('p');label.className='copy-label';label.textContent='浏览器未开放复制，可长按下方文字全选复制';message.append(label);const area=document.createElement('textarea');area.className='copy-fallback';area.readOnly=true;area.value=text;area.rows=6;message.append(area);area.select();scrollBottom()}
}
function wrapCanvas(ctx,text,maxWidth){const lines=[];let line='';for(const c of text){if(c==='\n'){lines.push(line);line='';continue}if(ctx.measureText(line+c).width>maxWidth&&line){lines.push(line);line=c}else line+=c}if(line)lines.push(line);return lines;}
function makeCard(){
  const r=reading,p=palaces[r.index],canvas=document.createElement('canvas');canvas.width=1080;let c=canvas.getContext('2d');
  c.font='30px "PingFang SC","Microsoft YaHei",sans-serif';const questionLines=wrapCanvas(c,r.question,800),bodyLines=wrapCanvas(c,r.text[0],800),nextLines=wrapCanvas(c,r.text[1],746);
  canvas.height=Math.max(1660,1370+questionLines.length*47+bodyLines.length*48+nextLines.length*46);
  const W=canvas.width,H=canvas.height;
  const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#183942');g.addColorStop(.5,'#122e34');g.addColorStop(1,'#0d252b');c.fillStyle=g;c.fillRect(0,0,W,H);
  c.strokeStyle='#a995663f';c.lineWidth=2;c.strokeRect(35,35,W-70,H-70);c.strokeStyle='#c3ad7560';c.strokeRect(47,47,W-94,H-94);
  for(let i=0;i<3;i++){c.beginPath();c.moveTo(0,470+i*40);c.bezierCurveTo(170,270+i*25,320,510-i*30,470,390+i*25);c.bezierCurveTo(650,500-i*30,830,260+i*30,W,450+i*20);c.lineTo(W,620);c.lineTo(0,620);c.fillStyle=['#66867916','#8b9a7613','#9baa8410'][i];c.fill()}
  c.textAlign='center';c.fillStyle='#cbb680';c.font='23px "Songti SC",serif';c.fillText('一 念 之 间',W/2,111);
  c.fillStyle='#ede2c8';c.font='60px "Songti SC",STSong,serif';c.fillText('小 六 壬',W/2,199);
  c.strokeStyle='#a88f5a';c.beginPath();c.arc(W/2,345,90,0,Math.PI*2);c.stroke();c.beginPath();c.arc(W/2,345,100,0,Math.PI*2);c.strokeStyle='#b6a16840';c.stroke();
  c.fillStyle='#dbc58f';c.font='62px "Songti SC",serif';c.fillText(p.word,W/2,365);c.font='17px sans-serif';c.fillStyle='#abbb9d';c.fillText('心 有 所 念',W/2,402);
  for(let i=0;i<36;i++){const a=i*Math.PI/18;c.beginPath();c.moveTo(W/2+Math.cos(a)*114,345+Math.sin(a)*114);c.lineTo(W/2+Math.cos(a)*(i%3===0?123:118),345+Math.sin(a)*(i%3===0?123:118));c.strokeStyle='#b5a16a70';c.stroke()}
  c.fillStyle='#f1ead9';c.fillRect(83,512,914,H-660);c.strokeStyle='#b19e6c70';c.strokeRect(97,526,886,H-688);
  c.fillStyle='#887956';c.font='20px sans-serif';c.fillText('此 刻 的 签 意 · 第 三 宫 为 主',W/2,588);c.fillStyle='#29483d';c.font='91px "Songti SC",STSong,serif';c.fillText(p.name,W/2,708);c.fillStyle='#8a805c';c.font='29px "Songti SC",serif';c.fillText(p.poem,W/2,763);
  c.save();c.translate(887,650);c.rotate(.065);c.strokeStyle='#a15f46';c.lineWidth=2;c.strokeRect(-23,-43,46,86);c.fillStyle='#a15f46';c.font='24px "Songti SC",serif';c.fillText('一',0,-11);c.fillText('念',0,20);c.restore();
  c.strokeStyle='#b8a97b66';c.beginPath();c.moveTo(151,810);c.lineTo(929,810);c.stroke();
  r.path.forEach((idx,i)=>{const x=255+i*285;c.fillStyle='#948567';c.font='20px sans-serif';c.fillText(`第${['一','二','三'][i]}数 · ${r.numbers[i]}`,x,862);c.fillStyle=i===2?'#9d693e':'#3c5346';c.font='31px "Songti SC",serif';c.fillText(palaces[idx].name+(i===2?' · 主':''),x,911);if(i<2){c.fillStyle='#b1a274';c.font='28px serif';c.fillText('→',x+140,896)}});
  let y=983;c.textAlign='left';c.font='30px "PingFang SC",sans-serif';c.fillStyle='#3c5346';questionLines.forEach((s,i)=>{c.fillText((i===0?'“':'')+s+(i===questionLines.length-1?'”':''),140,y);y+=47});
  y+=29;c.font='22px sans-serif';c.fillStyle='#967344';c.fillText('这件事，先这样看',140,y);y+=49;c.font='30px "PingFang SC",sans-serif';c.fillStyle='#45594c';bodyLines.forEach(s=>{c.fillText(s,140,y);y+=48});
  y+=22;c.fillStyle='#e5decc';c.fillRect(130,y-5,820,88+nextLines.length*46);c.fillStyle='#b19e6e';c.fillRect(130,y-5,4,88+nextLines.length*46);y+=36;c.font='22px sans-serif';c.fillStyle='#907047';c.fillText('可以做的一小步',159,y);y+=48;c.font='29px "PingFang SC",sans-serif';c.fillStyle='#45594c';nextLines.forEach(s=>{c.fillText(s,159,y);y+=46});
  c.textAlign='center';c.font='20px "Songti SC",serif';c.fillStyle='#b7b798';c.fillText('签 意 是 一 种 提 醒，行 动 仍 由 你 决 定',W/2,H-96);c.fillStyle='#8ca393';c.font='17px sans-serif';c.fillText('民俗体验 · 仅供娱乐',W/2,H-60);
  return canvas.toDataURL('image/png');
}
function exportCard(){
  if(!reading?.path)return;lastFocus=document.activeElement;
  try{const url=makeCard();$('#card-preview').src=url;$('#save-card').href=url;$('#save-card').download=`小六壬-${palaces[reading.index].name}-签卡.png`;$('#export-dialog').showModal()}catch(e){toast('签卡生成未完成，请再试一次')}
}
$('#close-export').onclick=()=>$('#export-dialog').close();$('#export-dialog').addEventListener('close',()=>lastFocus?.focus());$('#export-dialog').addEventListener('click',e=>{if(e.target===$('#export-dialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}});
$('#save-card').onclick=()=>toast('已发起保存，也可长按图片');
$('#question-form').addEventListener('submit',e=>{e.preventDefault();startQuestion($('#question').value)});
$('#question').addEventListener('input',()=>$('#question-error').textContent='');
document.querySelectorAll('.example').forEach(button=>button.onclick=()=>startQuestion(button.dataset.question,button.dataset.kind));
$('#wheel-start').onclick=()=>{$('#question').scrollIntoView({behavior:'smooth',block:'center'});$('#question').focus({preventScroll:true})};
$('#back-home').onclick=()=>showHome();$('#new-question').onclick=()=>showHome(true);window.addEventListener('popstate',()=>showHome());
$('#follow-form').addEventListener('submit',e=>{e.preventDefault();follow($('#follow-input').value)});
if(location.hash)history.replaceState(null,'',location.pathname+location.search);
