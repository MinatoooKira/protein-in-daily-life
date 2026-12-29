// Revolve a shallow enamel dish, including its underside and foot, so it reads
// from the counter close-up as well as from Sam's eye-level follow camera.
export function breakfastPlate(K){
  const plate=new K.E.Group();plate.name='Egg Stop enamel plate';K.root.add(plate);
  const profile=[
    [0,.005],[.080,.005],[.081,0],[.091,0],[.094,.005],
    [.145,.015],[.169,.028],[.171,.033],[.168,.036],[.161,.035],
    [.156,.031],[.140,.024],[.115,.017],[.080,.015],[0,.015]
  ];
  const colors=['ivory','shade','shade','ivory','ivory','ivory','marine','marine','ivory','teal','ivory','ivory','ivory','ivory'];
  for(let i=0;i<profile.length-1;i++){
    const [r,y]=profile[i],[s,h]=profile[i+1],points=[],faces=[];
    for(let j=0;j<32;j++){
      const a=j*Math.PI/16,b=(j+1)*Math.PI/16,k=points.length;
      for(const [radius,height,angle] of [[r,y,a],[s,h,a],[s,h,b],[r,y,b]])
        points.push([radius*Math.cos(angle),height,radius*Math.sin(angle)]);
      faces.push(k,k+1,k+2,k,k+2,k+3);
    }
    K.surface(plate,points,faces,colors[i]);
  }
  return plate;
}
