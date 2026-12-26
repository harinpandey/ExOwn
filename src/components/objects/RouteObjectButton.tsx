"use client";
import { Suspense } from "react";
import { usePathname,useSearchParams } from "next/navigation";
import { collectionForRoute } from "./catalog";
import ObjectExplorerButton from "./ObjectExplorerButton";
function RouteButton(){const pathname=usePathname();const query=useSearchParams();return <ObjectExplorerButton key={pathname+"?"+query.toString()} collection={collectionForRoute(pathname,query.toString())} label="Explore this section in 3D" variant="header"/>;}
export default function RouteObjectButton(){return <Suspense fallback={null}><RouteButton/></Suspense>;}
