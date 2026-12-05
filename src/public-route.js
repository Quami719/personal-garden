export function showPublicHome(search,publicBuild=false){
 const query=new URLSearchParams(search);
 return !query.has('app')&&(publicBuild||query.has('about'));
}
