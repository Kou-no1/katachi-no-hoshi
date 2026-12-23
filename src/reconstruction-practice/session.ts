import type {GameContext} from '../types';
import type {Block} from '../geometry/blocks';
import {validateReconstruction} from '../geometry/reconstruction';
import {editColumn,type ColumnAction} from '../geometry/construction';
import {problem,parseSeed,type Family,type Problem} from './problems';
import {profile,toHeights} from './solver';

type Page='predict'|'build'|'success'|'reason'|'paper'|'end';
type Records=NonNullable<GameContext['practice']>;
export class PracticeSession {
  page:Page;
  readonly index;
  readonly id;
  readonly build?:Problem;
  paper?:Problem;
  predict?:number;
  reason:number|null=null;
  choice:number|null|undefined;
  hint=0;
  blocks:Block[]=[];
  private history:Block[][]=[];
  result?:ReturnType<typeof validateReconstruction>;
  private started=false;
  constructor(readonly family:Family,seed:string,private records:Records){
    const start=parseSeed(seed);
    this.index=start.index;
    this.id='reconstruction-'+family;
    if(start.paper){
      this.page='paper';
      this.openPaper();
    }else{
      this.build=problem(family,this.index,'build');
      this.page='predict';
    }
  }
  get canUndo(){return this.history.length>0}
  get reasonLimit(){
    const {x,z}=this.build!.reason!;
    return profile(this.build!.heights).limit(x,z);
  }
  start(n:number){
    if(this.page!=='predict'||!this.build?.choices.includes(n))return;
    if(!this.started){
      this.records.open(this.id,String(this.index),this.family==='corner'?'basic':'applied');
      this.started=true;
    }
    if(!this.paper&&!this.result?.matches)this.predict=n;
    this.page='build';
  }
  support(){
    if(this.page==='build'&&!this.paper&&this.hint<3)this.records.support(this.id,++this.hint);
  }
  edit(action:ColumnAction|'undo',i=0){
    if(this.page!=='build'||this.paper)return false;
    if(action==='undo'){
      if(!this.canUndo)return false;
      this.blocks=this.history.pop()!;
    }else{
      const next=editColumn(this.blocks,i%3,Math.floor(i/3),action);
      if(next.length===this.blocks.length)return false;
      this.history.push(this.blocks);
      if(this.history.length>60)this.history.shift();
      this.blocks=next;
    }
    this.result=undefined;
    this.reason=null;
    return true;
  }
  check(){
    if(this.page!=='build'||!this.blocks.length)return;
    this.result=validateReconstruction(this.blocks,this.build!.task);
    // The active episode belongs to the paper question once it is opened.
    if(!this.paper)this.records.answer(this.id,this.result.matches,false,
      JSON.stringify({v:1,predict:this.predict,heights:toHeights(this.blocks)}));
    if(this.result.matches)this.page='success';
  }
  explain(){
    if(this.page==='success')this.page='reason';
  }
  respond(n:number){
    if(this.page==='reason'&&this.reason===null&&[1,2,3].includes(n))this.reason=n;
  }
  openPaper(){
    if(this.page!=='paper'&&(this.page!=='reason'||this.reason===null))return;
    if(!this.paper){
      this.paper=problem(this.family,this.index,'paper');
      this.records.open(this.id,'paper:'+this.index,'transfer');
    }
    this.page='paper';
  }
  answer(n:number|null){
    if(this.page!=='paper'||this.choice!==undefined||!(n===null||this.paper!.choices.includes(n)))return;
    this.choice=n;
    this.records.answer(this.id,n===this.paper!.answer,false,JSON.stringify({
      v:1,reason:this.reason,reasonCorrect:this.reason===null?null:this.reason===this.reasonLimit,choice:n,
    }));
  }
  finish(){if(this.page==='paper'&&this.choice!==undefined)this.page='end'}
  back(){
    if(this.page==='end')this.page='paper';
    else if(this.page==='paper'&&this.build)this.page='reason';
    else if(this.page==='reason')this.page='success';
    else if(this.page==='success')this.page='build';
    else if(this.page==='build')this.page='predict';
  }
}
