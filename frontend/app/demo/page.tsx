"use client";

import React from 'react';
import Link from "next/link";

const DemoCatalogue = () => {
  return (
    <div
        style={{
            height:"87vh",
            backgroundColor:"rgba(21,21,21,0.81)"
        }}
    >
        <div style={{padding:"6rem",textAlign:"center"}}>
            <div style={{display:"flex",flexDirection:"column",margin:"2rem 2.5rem"}}>
                <ul
                style={{fontSize:"1.15rem",color:"white",marginTop:"2.75rem",textAlign:"left"}}>
                    Fiction Sample
                    <li style={{marginTop:"0.25rem",marginLeft:"1.25rem"}}>
                        <Link href="/demo/story/affection">Affection in Old English</Link>
                    </li>
                    <li style={{marginTop:"0.25rem",marginLeft:"1.25rem"}}>
                        <Link href="/demo/story/children-songs">Japanese Children Songs</Link>
                    </li>
                    <li style={{marginTop:"0.25rem",marginLeft:"1.25rem"}}>
                        <Link href="/demo/story/revenge">Revenge of an Assassin</Link>
                    </li>
                </ul>
            </div>
        </div>
    </div>
  );
};

export default DemoCatalogue;
