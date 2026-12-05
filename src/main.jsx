import React from "react";
import { createRoot } from "react-dom/client";
import {showPublicHome} from './public-route.js';
import './style.css';

const root=createRoot(document.getElementById("root"));
if(import.meta.env.DEV&&location.pathname==='/dev/stellar'){
  import('./dev/StellarLab.jsx').then(({default:StellarLab})=>root.render(<StellarLab/>));
}else if(showPublicHome(location.search,import.meta.env.LUMARI_PUBLIC_HOME)){
  import('./PublicHome.jsx').then(({default:PublicHome})=>root.render(<PublicHome/>));
}else{
  import('./App.jsx').then(({default:App})=>root.render(<App/>));
}
