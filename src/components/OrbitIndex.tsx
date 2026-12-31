import { routeToHash } from '../navigation/routes.ts';

const topics = [
  ['ویتامین D3','ویتامین د۳',290,330],
  ['آهن','آهن',777,330],
  ['مولتی‌ویتامین','مولتی ویتامین',1260,330],
  ['زینک','زینک',1758,330],
  ['پروبیوتیک','پروبیوتیک',290,975],
  ['امگا ۳','امگا',777,975],
  ['کلسیم','کلسیم',1260,975],
  ['ویتامین C','ویتامین سی',1758,975],
  ['مکمل‌های اشتها','اشتها',290,1610],
] as const;
const tools = [
  ['حجم داروی خوراکی','fever-dose',777],
  ['پایش رشد و قد','growth',1260],
  ['جدول واکسیناسیون','vaccines',1758],
] as const;

export function OrbitArt({x,y}:{x:number;y:number}) {
  return <span aria-hidden="true" className="orbit-art" style={{
    backgroundPosition: ((x-230)/1588*100)+'% '+((y-230)/1588*100)+'%',
  }}/>;
}

export function OrbitIndex({search}:{search:(term:string)=>void}) {
  return <details className="orbit-index">
    <summary>راهنمای تصویری مکمل‌ها و ابزارهای کودک</summary>
    <div>
      {topics.map(([title,term,x,y])=><button key={title} type="button" onClick={()=>search(term)}>
        <OrbitArt x={x} y={y}/>{title}
      </button>)}
      {tools.map(([title,name,x])=><a key={name} href={routeToHash({name})}>
        <OrbitArt x={x} y={1610}/>{title}
      </a>)}
    </div>
  </details>;
}
