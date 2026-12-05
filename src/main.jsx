import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";

const root=createRoot(document.getElementById("root"));
if(import.meta.env.DEV&&location.pathname==='/dev/stellar'){
  import('./dev/StellarLab.jsx').then(({default:StellarLab})=>root.render(<StellarLab/>));
}else root.render(<App/>);
