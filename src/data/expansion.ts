import { movie, season } from './factory';
import type { ContentItem } from '../types/content';
import { TMDB_REFS } from './tmdb-ids';

const checked = '2026-12-16';
function source(id:string) {
  const ref = TMDB_REFS[id]!;
  return { label:'TMDB listing and reported running time', url:`https://www.themoviedb.org/${ref.kind}/${ref.tmdbId}${ref.season ? '/season/'+ref.season : ''}` };
}

function oneShot(id:string,date:string,min:number,chars:string) {
  const src = [source(id),{label:'US home media release chronology',url:'https://en.wikipedia.org/wiki/Marvel_One-Shots'}];
  return movie({id,title:TMDB_REFS[id]!.title,date,min,chars,type:'short',mcu:true,u:'mcu',verified:checked,src});
}

function series(st:string,slug:string,n:number,date:string,times:number[],animated:boolean) {
  const runtimeSource = slug === 'spider-noir'
    ? [{label:'Prime Video listed episode runtimes (minute-rounded)',url:'https://www.primevideo.com/detail/0TPA7F48GEJVGD8KKM1NC6QQ9Q'}]
    : [];
  const id = slug+'-s'+n;
  const item = season({series:slug,st,n,date,eps:times.length,avg:0,animated,
    mcu:animated,u:animated?'mcu':'other-tv',canon:animated?'mcu-canon':'disputed',
    chars:animated?'Groot':'Spider-Noir',verified:checked,src:[source(id),...runtimeSource]});
  return {...item,episodeRuntimes:times,runtimeMinutes:times.reduce((a,b)=>a+b,0),runtimeConfidence:'reported' as const};
}

export const EXPANSION:ContentItem[] = [
  oneShot('the-consultant-2011','2011-09-13',4,'Phil Coulson'),
  oneShot('a-funny-thing-happened-on-the-way-to-thors-hammer-2011','2011-10-25',4,'Phil Coulson'),
  oneShot('item-47-2012','2012-09-25',12,''),
  oneShot('agent-carter-one-shot-2013','2013-09-03',15,'Peggy Carter'),
  oneShot('all-hail-the-king-2014','2014-02-04',14,'Trevor Slattery'),
  movie({id:'punisher-one-last-kill-2026',title:'The Punisher: One Last Kill',type:'special',
    date:'2026-05-12',min:51,chars:'Punisher',u:'mcu',mcu:true,verified:checked,
    src:[source('punisher-one-last-kill-2026'),{label:'Disney+ US premiere',url:'https://press.disneyplus.com/news/next-on-disney-plus-may-2026'}]}),
  series('I Am Groot','i-am-groot',1,'2022-08-10',[6,6,6,6,5],true),
  series('I Am Groot','i-am-groot',2,'2023-09-06',[5,4,5,4,6],true),
  // Use the distributor's displayed full-episode runtimes for viewing plans.
  // TMDB's episode runtime values are consistently shorter on the current listing.
  series('Spider-Noir','spider-noir',1,'2026-05-25',[47,43,47,49,50,43,43,48],false),
];
