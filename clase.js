'use strict';
// Una pantalla por pareja. Las respuestas se comprueban en el navegador.
const classroomIds=['lugares','colores','compras'];
const inClass=id=>classroomIds.includes(id);
const classroom={
  lugares:{
    title:'¿Dónde estoy?',pic:0,count:6,
    subtitle:'Describe un lugar sin decir su nombre. Tu pareja lo adivina.',
    first:'Describe el lugar con dos pistas. No digas el nombre.',
    second:'Haz una pregunta y escribe el nombre del lugar.',
    solo:'Lee las dos pistas y escribe el lugar con su artículo.',
    help:'Di qué hay en el lugar y qué haces allí. Tu pareja puede hacer preguntas. Al escribir, usa el artículo cuando hace falta.'
  },
  colores:{
    title:'Dos verdades y una mentira',pic:4,count:4,
    subtitle:'Cambia un color en tu descripción. Tu pareja corrige la frase.',
    first:'Describe tres cosas de la foto. Cambia un solo color.',
    second:'Identifica la mentira y escribe el color correcto.',
    solo:'Busca la frase falsa y corrige el color.',
    help:'Mira la foto. El color concuerda con la cosa que describes. Por ejemplo, el libro rojo, la mesa roja, los libros rojos y las mesas rojas. Azul y verde solo cambian en plural.'
  },
  compras:{
    title:'¿Me alcanza?',pic:1,count:4,
    subtitle:'Pide dos productos y pregunta los precios. ¿Tienes suficiente dinero?',
    first:'Compra dos productos. Pregunta los precios y respeta tu presupuesto.',
    second:'Vende los productos y escribe el total en palabras.',
    solo:'Lee el pedido, elige dos productos y escribe el total en palabras.',
    help:'Quien compra sabe cuánto dinero tiene. Quien vende tiene la lista de precios. Busquen una compra posible. Para el total, escribe un número en letras, por ejemplo, ocho.'
  }
};
const riddles=[
  [0,'la ferretería','un martillo','comprar herramientas','Hay martillos y clavos.','Aquí compro herramientas.'],
  [1,'Tamales Lupita','maíz','comer un tamal','Tengo hambre.','Aquí pido un tamal de pollo.',['el restaurante','el restaurante tamales lupita','la tamalería']],
  [2,'el salón de belleza','un espejo','cortarme el pelo','Hay espejos y sillas.','Aquí me corto el pelo.',['el salón','la peluquería']],
  [3,'la pescadería','hielo','comprar comida del mar','Hay hielo en el mostrador.','Aquí compro pescado fresco.'],
  [4,'la iglesia','una cruz','ver una puerta roja','Hay una cruz en la pared.','La puerta es roja. Estoy en la calle 112.',['la iglesia de la calle 112']],
  [5,'la bodega','pan y leche','comprar agua','Venden pan y leche.','Es una tienda pequeña en la avenida Lexington.',['la tienda','la tienda de comestibles']],
  [6,'la floristería','rosas','comprar un ramo','Aquí hay rosas y otras plantas.','Compro un ramo para Ana.',['la florería','la tienda de flores']],
  [8,'el mural','una bicicleta','ver arte en la calle','Hay una mujer pintada en la pared.','Veo una bicicleta en la calle 111.']
];
// Foto y tres detalles. El último campo es una alternativa falsa para la versión individual.
const photoRounds=[
  [4,['La puerta','rojo','amarillo'],['Los barrotes de la verja','negro','blanco'],['La cruz del letrero','negro','rojo']],
  [8,['Las ruedas de la bicicleta','negro','rojo'],['El asiento','negro','amarillo'],['La bicicleta','azul','verde']],
  [3,['Las letras grandes','azul','verde'],['El fondo del letrero','blanco','amarillo'],['Los marcos de las puertas','negro','rojo']],
  [7,['Las puertas de la iglesia','rojo','negro'],['El poste de luz','negro','amarillo'],['Los ladrillos','rojo','blanco']],
  [1,['Los números del toldo','blanco','negro'],['El toldo','rojo','azul'],['Las letras del nombre Lupita','rojo','verde']],
  [5,['Las letras grandes','rojo','verde'],['El borde de las letras','blanco','amarillo'],['El coche de la izquierda','blanco','azul']]
];
const pricesInWords=['cero','uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez','once','doce','trece','catorce','quince'];
// Cada encargo tiene más de una solución. Los precios son ficticios.
const shopRounds=[
  {pic:1,budget:7,want:'Quieres un tamal de pollo y una bebida.',must:[0,0],
   groups:[['Un tamal',['de pollo',4],['de queso',3],['de frijoles',3]],['Una bebida',['agua',1],['jugo',3],['chocolate caliente',4]]]},
  {pic:6,budget:10,want:'Quieres flores y una tarjeta roja para Ana.',must:[1,1],
   groups:[['Flores',['dos rosas',5],['tres girasoles',7],['un ramo grande',10]],['Una tarjeta',['blanca',2],['roja',3],['verde',1]]]},
  {pic:5,budget:8,want:'Quieres un sándwich y una botella de agua.',must:[1,0],
   groups:[['Un sándwich',['de queso',4],['de jamón',6],['de pollo',7]],['Una bebida',['agua',2],['jugo',3],['leche',2]]]},
  {pic:1,budget:9,want:'Quieres dos tamales de queso y algo para beber.',must:[0,1],
   groups:[['Dos tamales',['de pollo',7],['de queso',6],['de frijoles',5]],['Una bebida',['café',2],['jugo',3],['chocolate caliente',4]]]},
  {pic:5,budget:6,want:'Quieres dos manzanas y algo de pan.',must:[0,2],
   groups:[['Fruta',['tres naranjas',4],['dos plátanos',2],['dos manzanas',3]],['Pan',['un pan pequeño',1],['dos panes',3],['un pan grande',4]]]},
  {pic:0,budget:12,want:'Quieres un martillo y una caja de clavos pequeños.',must:[1,0],
   groups:[['Un martillo',['pequeño',6],['mediano',9],['grande',11]],['Una caja de clavos',['pequeños',3],['grandes',4],['medianos',3]]]}
];
const decks={lugares:riddles,colores:photoRounds,compras:shopRounds};
const firstRole=()=>state.index%2?'B':'A';
const secondRole=()=>state.index%2?'A':'B';
const currentCard=()=>decks[active][state.deck[state.index]];
const clean=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[.,!¡¿?]/g,'').replace(/\s+/g,' ').trim();
function stageClass(step){
  state.phase=step;save();renderGame();
}
function classroomIntro(g){
  promptFor('En clase · '+g.count+' rondas',g.title,'En parejas, con una sola pantalla.');
  const turns=el('div','turns');
  for(const [role,line] of [['A',g.first],['B',g.second]]){
    const row=el('p');row.append(el('strong','',role),el('span','',line));turns.append(row);
  }
  turns.append(el('p','switchNote','Cambien de papel en cada ronda.'));
  $('exercise').append(turns);
  function begin(solo){
    state.solo=solo;state.started=true;state.answers=[];
    state.deck=mix(decks[active].map((_,i)=>i)).slice(0,g.count);
    if(active==='colores'){
      // Cada partida incluye el mural y una descripción con un sujeto en plural.
      if(!state.deck.includes(1))state.deck[2]=1;
    }
    startClassRound();
  }
  next('Empezar en pareja',()=>begin(false));
  button($('continue'),'Jugar individualmente',()=>begin(true));
}
function startClassRound(){
  state.draft='';state.pick=-1;state.basket=[-1,-1];state.tries=0;
  state.lie=active==='colores'&&state.solo?Math.floor(Math.random()*3):-1;
  stageClass(state.solo?'answer':'ready');
}
function roundPrompt(title,line,role=''){
  const count=state.deck.length;
  const who=state.solo?'Individual':role?'Turno de '+role:'En pareja';
  promptFor('Ronda '+(state.index+1)+' de '+count+' · '+who,title,line);
}
function classroomGame(){
  const g=classroom[active];
  if(state.done){classSummary(g);return}
  if(!state.deck){classroomIntro(g);return}
  const a=firstRole(),b=secondRole();
  if(state.phase==='ready'){
    roundPrompt('Turno de '+a,b+', mira a otro lado. '+a+', abre tu tarjeta en secreto.');
    next('Ver mi tarjeta',()=>stageClass('secret'));return;
  }
  const card=currentCard();
  if(state.phase==='solved'){
    classPhoto(state.answers[state.index].pic);
    roundPrompt(state.answers[state.index].title,state.answers[state.index].line);
    if(state.answers[state.index].detail)lines($('exercise'),state.answers[state.index].detail);
    const last=state.index+1===state.deck.length;
    next(last?'Ver el resumen':state.solo?'Siguiente ronda':'Cambiar de turno',()=>{
      if(last){finish();return}
      state.index++;startClassRound();
    });
    return;
  }
  const secret=state.phase==='secret';
  if(active==='lugares')playPlace(card,secret,a,b);
  if(active==='colores')playColor(card,secret,a,b);
  if(active==='compras')playShop(card,secret,a,b);
}
function classPhoto(pic){
  const name=walks.find(w=>w.pic===pic).title;
  $('activity').classList.add('withPhoto');
  $('scene').append(photo(pic,name),el('div','placeCaption',name));
}
function passScreen(b){
  next('Ocultar y pasar a '+b,()=>stageClass('answer'));
}
function classResult(pic,title,line,detail=''){
  state.answers[state.index]={pic,title,line,detail};
  stageClass('solved');
}
function classError(title,detail){
  state.tries++;recordError(state.index);feedback(title,detail,false);
}
function classSummary(g){
  promptFor('Actividad completa',g.title,'Repasa las frases de la clase.');
  const list=el('ol','classSummary');
  for(const {pic,line} of state.answers){
    const item=el('li'),name=walks.find(w=>w.pic===pic).title;
    const text=el('div');
    text.append(el('strong','',name),el('p','',line));
    item.append(photo(pic,''),text);list.append(item);
  }
  $('exercise').append(list);
  const nextId={lugares:'colores',colores:'compras',compras:'frases'}[active];
  link($('continue'),games.find(g=>g.id===nextId).title,nextId,'primary');
  button($('continue'),'Otra vez',resetGame);
}
// Una respuesta escrita por turno. Acepta mayúsculas, espacios y teclados sin tildes.
function writeAnswer(label,check){
  const field=el('input','classInput');
  field.type='text';field.value=state.draft||'';field.maxLength=75;
  field.setAttribute('autocomplete','off');field.setAttribute('autocapitalize','none');
  field.spellcheck=false;
  const group=el('label','answerField');group.append(el('span','',label),field);
  $('exercise').append(group);
  const submit=next('Comprobar',()=>{
    if(clean(field.value))check(clean(field.value));
    else field.focus();
  });
  submit.disabled=!clean(field.value);
  field.oninput=()=>{state.draft=field.value;submit.disabled=!clean(field.value);feedback('');save()};
  field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();submit.click()}};
  return field;
}
function classNote(text){$('exercise').append(el('p','dialogue',text))}
function playPlace(card,secret,a,b){
  const [pic,place,thing,verb,line1,line2,alternatives=[]]=card;
  if(secret){
    classPhoto(pic);
    roundPrompt('Da dos pistas.', 'Describe el lugar sin decir su nombre. '+b+' no mira.',a);
    classNote('Aquí hay…');lines($('exercise'),thing);
    classNote('Aquí puedo…');lines($('exercise'),verb);
    passScreen(b);return;
  }
  roundPrompt('¿Dónde estoy?',state.solo?classroom.lugares.solo:'Haz una pregunta y escribe el lugar con su artículo.',b);
  classNote(state.solo?line1+' '+line2:'¿Qué hay allí? ¿Qué puedes hacer allí?');
  writeAnswer('Estás en…',raw=>{
    const guess=raw.replace(/^(?:estas en|estoy en|en) /,'');
    const names=[place,...alternatives].map(clean);
    if(names.includes(guess)){
      classResult(pic,'¡Aquí estoy!','Estás en '+place+'.',line1+' '+line2);return;
    }
    const article=x=>x.replace(/^(el|la|un|una) /,'');
    const near=names.some(x=>article(x)===article(guess));
    classError(near?'Revisa el artículo.':'Prueba con otro lugar.',near?'¿El o la?':state.solo?line1:'Pide otra pista.');
    if(state.tries>=2&&!$('tools').children.length)button($('tools'),'Consultar el vocabulario',()=>{
      lines(modal('Los lugares del barrio'),riddles.map(row=>row[1]).join(' · '));
    },'link');
  });
}
function describeItem([subject,base,other]){
  const [art,noun]=subject.split(' '),plural=art==='Los'||art==='Las',fem=art==='La'||art==='Las';
  const stem=subject+(plural?' son ':' es ');
  function form(color,f=fem,p=plural){
    return (color.endsWith('o')&&f?color.slice(0,-1)+'a':color)+(p?'s':'');
  }
  const answer=form(base),head=art.toLowerCase()+' '+noun;
  const reason=base.endsWith('o')?(fem?'femenino':'masculino')+' '+(plural?'plural':'singular'):(plural?'plural':'singular');
  return {subject,stem,head,answer,truth:stem+answer+'.',falsehood:stem+form(other)+'.',reason,
    check(raw){
      const phrase=clean(raw).replace(new RegExp('^('+clean(subject)+'|'+clean(head)+') '),'');
      if(phrase.startsWith(plural?'es ':'son '))return 'Revisa el verbo.';
      const value=phrase.replace(/^(es|son) /,'');
      if(value===answer)return '';
      if(value===form(base,!fem,!plural)&&base.endsWith('o'))return 'Revisa el género y el número.';
      if(value===form(base,!fem))return 'Revisa el género.';
      if(value===form(base,fem,!plural))return 'Revisa el número.';
      return 'Revisa el color en la foto.';
    }};
}
function playColor(card,secret,a,b){
  const [pic,...details]=card,items=details.map(describeItem);
  classPhoto(pic);
  if(secret){
    roundPrompt('Elige tu mentira.','Elige un detalle en secreto. Di tres frases. Cambia solo el color de ese detalle.',a);
  }else{
    roundPrompt('¿Cuál es la mentira?',state.solo?classroom.colores.solo:'Escucha las tres frases. Elige el detalle con el color falso y corrígelo.',b);
  }
  const list=el('div','spokenList');
  $('exercise').append(list);
  items.forEach((item,j)=>{
    const label=state.solo?(j===state.lie?item.falsehood:item.truth):item.subject;
    const btn=button(list,label,()=>{
      if(secret){
        state.lie=j;save();renderGame();return;
      }
      state.pick=j;state.draft='';save();renderGame();
    });
    btn.setAttribute('aria-pressed',String(j===(secret?state.lie:state.pick)));
  });
  if(secret){
    if(state.lie!==-1){
      classNote(('Cambia el color de '+items[state.lie].head+'.').replace(' de el ',' del '));
      passScreen(b);
    }
    return;
  }
  if(state.pick<0)return;
  const item=items[state.pick];
  writeAnswer(item.stem+'…',raw=>{
    if(state.pick!==state.lie){
      classError('Esa frase es verdadera.',state.solo?'Compara las otras frases con la foto.':'Pide a tu pareja que repita las frases.');return;
    }
    const error=item.check(raw);
    if(error){
      classError(error,error.includes('color')?'Mira otra vez '+item.head+'.':'Describe '+item.head+' en '+item.reason+'.');return;
    }
    classResult(pic,'¡Mentira descubierta!',item.truth,'La forma correcta para '+item.head+' está en '+item.reason+'.');
  });
}
function playShop(card,secret,a,b){
  const {pic,want,budget,groups,must}=card;
  const mission='Tienes '+budget+' dólares. '+want;
  if(secret){
    classPhoto(pic);
    roundPrompt('Tú compras.',mission,a);
    classNote('¿Cuánto cuesta…? ¿Y cuánto cuestan…?');
    lines($('exercise'),'Recuerda el pedido y tu presupuesto. Pasa la pantalla y pregunta los precios.');
    passScreen(b);return;
  }
  const name=walks.find(w=>w.pic===pic).title;
  roundPrompt(name,state.solo?mission:'Tú vendes. Di los precios y marca lo que pide tu pareja.',b);
  const menu=el('div','priceList');$('exercise').append(menu);
  groups.forEach(([title,...options],i)=>{
    const group=el('fieldset');group.append(el('legend','',title));menu.append(group);
    options.forEach(([text,price],j)=>{
      const line=el('label'),option=el('input');
      option.type='radio';option.name='product'+i;option.checked=state.basket[i]===j;
      option.onchange=()=>{state.basket[i]=j;state.draft='';field.value='';field.oninput()};
      line.append(option,el('span','',text),el('strong','','$'+price));group.append(line);
    });
  });
  const field=writeAnswer('Total en palabras',raw=>{
    const [i,j]=state.basket;
    if(i<0||j<0){classError('Falta un producto.','Elige uno de cada grupo.');return}
    if(state.basket[must[0]]!==must[1]){
      classError('El pedido es diferente.',state.solo?'Lee el pedido otra vez.':'Pide a tu pareja que repita el pedido.');return;
    }
    const total=groups[0][i+1][1]+groups[1][j+1][1];
    if(total>budget){classError('No alcanza el dinero.','Busca una opción más barata.');return}
    const n=raw.replace(/^son /,'').replace(/ dolares?$/,'');
    if(n!==pricesInWords[total]){
      classError(Number(n)===total?'Escribe el número en letras.':'Revisa el total.', 'Suma los dos precios y escribe el número en español.');return;
    }
    const change=budget-total;
    const nameOf=(group,n)=>{
      const title=group[0].toLowerCase(),opt=group[n+1][0];
      if(title==='una bebida')return {agua:'una botella de agua',jugo:'un jugo',leche:'un vaso de leche',café:'un café','chocolate caliente':'un chocolate caliente'}[opt];
      if(['pan','fruta','flores'].includes(title))return opt;
      return title+' '+opt;
    };
    const order=nameOf(groups[0],i)+' y '+nameOf(groups[1],j);
    const line=order[0].toUpperCase()+order.slice(1)+'. Son '+pricesInWords[total]+' dólares.';
    classResult(pic,'¡Compra hecha!',line,'Pagas con '+pricesInWords[budget]+' dólares. '+(change===0?'Pagas el precio exacto.':change===1?'Te queda un dólar.':'Te quedan '+pricesInWords[change]+' dólares.'));
  });
}
