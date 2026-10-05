"use client";
import {publicationDate} from "@/lib/article-publication";
import {RelativeTime} from "./research-time";

export function PublicationTime({value,note}:{value?:string|null,note?:string}){
 const date=publicationDate(value);
 if(!date)return <span className="publication-time">Publication date unknown</span>;
 const dateOnly=date.length===10;
 return <span className="publication-time" title={[dateOnly?`${date} · time not stated`:date,note].filter(Boolean).join("\n")}><time dateTime={date}>Published {date.slice(0,10)}</time>{!dateOnly&&<> · <RelativeTime value={date}/></>}</span>;
}
