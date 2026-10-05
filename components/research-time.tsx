"use client";
import {createContext,useContext,useEffect,useState,type ReactNode} from "react";
import {timeAgo} from "@/lib/research-status";
const Clock=createContext<number|null>(null);
export function TimeProvider({children}:{children:ReactNode}){const [now,setNow]=useState(Date.now);useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),5000);return()=>clearInterval(timer)},[]);return <Clock.Provider value={now}>{children}</Clock.Provider>}
export function useResearchNow(){return useContext(Clock)??Date.now()}
export function RelativeTime({value,prefix=""}:{value?:string|null,prefix?:string}){const at=useResearchNow();return <time dateTime={value||undefined} title={value?new Date(value).toLocaleString():"Time was not recorded for older items"} suppressHydrationWarning>{prefix}{timeAgo(value,at)}</time>}
