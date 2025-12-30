
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls';
import { BlockType, InventoryItem, ChatMessage } from '../types';
import HUD from './HUD';
import Chat from './Chat';
import { getAIChatResponse } from '../services/geminiService';

interface WorldViewProps {
  user: string;
  roomId: string;
  onLeave: () => void;
}

const BLOCKS: Record<BlockType, InventoryItem> = {
  grass: { type: 'grass', label: 'Grass Block', color: '#559028' },
  dirt: { type: 'dirt', label: 'Dirt', color: '#866043' },
  stone: { type: 'stone', label: 'Stone', color: '#7d7d7d' },
  cobblestone: { type: 'cobblestone', label: 'Cobblestone', color: '#5a5a5a' },
  wood: { type: 'wood', label: 'Oak Log', color: '#674a33' },
  leaves: { type: 'leaves', label: 'Oak Leaves', color: '#2d4c14' },
  diamond_ore: { type: 'diamond_ore', label: 'Diamond Ore', color: '#4eeded' }
};

const WorldView: React.FC<WorldViewProps> = ({ user, roomId, onLeave }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<PointerLockControls | null>(null);
  const blocksMapRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const otherPlayersRef = useRef<Map<string, THREE.Group>>(new Map());
  const channelRef = useRef<BroadcastChannel | null>(null);
  
  const [activeSlot, setActiveSlot] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [playerCount, setPlayerCount] = useState(1);

  const inventoryKeys = Object.keys(BLOCKS) as BlockType[];

  const addMessage = (sender: string, text: string, isAI: boolean) => {
    const newMessage: ChatMessage = {
      id: Math.random().toString(36).substr(2, 9),
      sender,
      text,
      isAI
    };
    setMessages(prev => [...prev.slice(-10), newMessage]);
  };

  const handleSendMessage = (text: string) => {
    addMessage(user, text, false);
    channelRef.current?.postMessage({ type: 'CHAT', sender: user, text });
    
    if (text.toLowerCase().includes('steve') || text.includes('?')) {
      getAIChatResponse(text, `${user} is digging in world ${roomId}`).then(res => {
        addMessage("Steve", res, true);
        channelRef.current?.postMessage({ type: 'CHAT', sender: 'Steve', text: res, isAI: true });
      });
    }
  };

  useEffect(() => {
    if (!containerRef.current) return;

    // SCENE
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x74ccf4);
    scene.fog = new THREE.Fog(0x74ccf4, 10, 80);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 10, 10);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: false });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new PointerLockControls(camera, renderer.domElement);
    controlsRef.current = controls;
    controls.addEventListener('lock', () => setIsLocked(true));
    controls.addEventListener('unlock', () => setIsLocked(false));

    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const sun = new THREE.DirectionalLight(0xffffff, 0.9);
    sun.position.set(20, 50, 20);
    sun.castShadow = true;
    scene.add(sun);

    const blockGeo = new THREE.BoxGeometry(1, 1, 1);
    
    const createBlock = (pos: [number, number, number], type: BlockType, silent = false) => {
      const key = `${Math.floor(pos[0])},${Math.floor(pos[1])},${Math.floor(pos[2])}`;
      if (blocksMapRef.current.has(key)) return;

      const material = new THREE.MeshLambertMaterial({ color: BLOCKS[type].color });
      const mesh = new THREE.Mesh(blockGeo, material);
      mesh.position.set(Math.floor(pos[0]), Math.floor(pos[1]), Math.floor(pos[2]));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      blocksMapRef.current.set(key, mesh);

      if (!silent) {
        channelRef.current?.postMessage({ type: 'BLOCK_PLACE', pos: [mesh.position.x, mesh.position.y, mesh.position.z], blockType: type });
      }
    };

    const removeBlock = (pos: THREE.Vector3, silent = false) => {
      const key = `${Math.floor(pos.x)},${Math.floor(pos.y)},${Math.floor(pos.z)}`;
      const block = blocksMapRef.current.get(key);
      if (block) {
        scene.remove(block);
        blocksMapRef.current.delete(key);
        if (!silent) {
          channelRef.current?.postMessage({ type: 'BLOCK_BREAK', pos: [block.position.x, block.position.y, block.position.z] });
        }
      }
    };

    // MULTIPLAYER AVATAR
    const createPlayerAvatar = (name: string) => {
      const group = new THREE.Group();
      group.name = name;
      
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1, 0.4), new THREE.MeshLambertMaterial({ color: 0x3366ff }));
      body.position.y = 0.5;
      group.add(body);
      
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshLambertMaterial({ color: 0xffcc99 }));
      head.position.y = 1.25;
      group.add(head);

      scene.add(group);
      return group;
    };

    const channel = new BroadcastChannel(`blockkkkky_v2_${roomId}`);
    channelRef.current = channel;

    channel.onmessage = (event) => {
      const data = event.data;
      switch (data.type) {
        case 'MOVE':
          if (data.user === user) return;
          let p = otherPlayersRef.current.get(data.user);
          if (!p) {
            p = createPlayerAvatar(data.user);
            otherPlayersRef.current.set(data.user, p);
            setPlayerCount(otherPlayersRef.current.size + 1);
            addMessage("System", `${data.user} joined the world.`, false);
          }
          p.position.set(data.pos.x, data.pos.y - 1.6, data.pos.z);
          p.rotation.y = data.rot;
          break;
        case 'BLOCK_PLACE':
          createBlock(data.pos, data.blockType, true);
          break;
        case 'BLOCK_BREAK':
          removeBlock(new THREE.Vector3(data.pos[0], data.pos[1], data.pos[2]), true);
          break;
        case 'CHAT':
          addMessage(data.sender, data.text, data.isAI || false);
          break;
        case 'HANDSHAKE':
          channel.postMessage({ type: 'MOVE', user, pos: camera.position, rot: camera.rotation.y });
          break;
      }
    };
    channel.postMessage({ type: 'HANDSHAKE', user });

    // WORLD GEN
    for (let x = -12; x < 12; x++) {
      for (let z = -12; z < 12; z++) {
        createBlock([x, 0, z], 'grass', true);
        if (Math.random() > 0.99) createBlock([x, 1, z], 'diamond_ore', true);
        else if (Math.random() > 0.97) createBlock([x, 1, z], 'stone', true);
      }
    }

    // CONTROLS
    let moveForward = false, moveBackward = false, moveLeft = false, moveRight = false, moveUp = false;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!controls.isLocked) return;
      switch (e.code) {
        case 'KeyW': moveForward = true; break;
        case 'KeyS': moveBackward = true; break;
        case 'KeyA': moveLeft = true; break;
        case 'KeyD': moveRight = true; break;
        case 'Space': moveUp = true; break;
        case 'Digit1': setActiveSlot(0); break;
        case 'Digit2': setActiveSlot(1); break;
        case 'Digit3': setActiveSlot(2); break;
        case 'Digit4': setActiveSlot(3); break;
        case 'Digit5': setActiveSlot(4); break;
        case 'Digit6': setActiveSlot(5); break;
        case 'Digit7': setActiveSlot(6); break;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'KeyW': moveForward = false; break;
        case 'KeyS': moveBackward = false; break;
        case 'KeyA': moveLeft = false; break;
        case 'KeyD': moveRight = false; break;
        case 'Space': moveUp = false; break;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const raycaster = new THREE.Raycaster();
    const handleMouse = (e: MouseEvent) => {
      if (!controls.isLocked) return;
      raycaster.setFromCamera(new THREE.Vector2(0,0), camera);
      const intersects = raycaster.intersectObjects(scene.children);
      
      if (intersects.length > 0) {
        const intersect = intersects[0];
        if (e.button === 0) { // BREAK
          removeBlock(intersect.object.position);
        } else if (e.button === 2) { // PLACE
          const pos = intersect.object.position.clone().add(intersect.face!.normal);
          createBlock([pos.x, pos.y, pos.z], inventoryKeys[activeSlot]);
        }
      }
    };
    window.addEventListener('mousedown', handleMouse);
    
    // RENDER
    const velocity = new THREE.Vector3();
    const clock = new THREE.Clock();
    let lastMoveTime = 0;

    const animate = () => {
      requestAnimationFrame(animate);
      const delta = clock.getDelta();
      
      if (controls.isLocked) {
        const speed = 12;
        velocity.set(0, 0, 0);
        if (moveForward) velocity.z += speed * delta;
        if (moveBackward) velocity.z -= speed * delta;
        if (moveLeft) velocity.x -= speed * delta;
        if (moveRight) velocity.x += speed * delta;
        if (moveUp) velocity.y += speed * delta;

        controls.moveRight(velocity.x);
        controls.moveForward(velocity.z);
        camera.position.y += velocity.y;
        if (camera.position.y < 1.6) camera.position.y = 1.6;

        // Sync position
        const now = Date.now();
        if (now - lastMoveTime > 40) {
          channel.postMessage({ type: 'MOVE', user, pos: camera.position, rot: camera.rotation.y });
          lastMoveTime = now;
        }
      }
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousedown', handleMouse);
      window.removeEventListener('resize', handleResize);
      channel.close();
      renderer.dispose();
      if (containerRef.current) containerRef.current.innerHTML = '';
    };
  }, [roomId, user, activeSlot]);

  return (
    <div ref={containerRef} className="w-full h-full relative bg-[#74ccf4] overflow-hidden select-none">
      {/* Reticle */}
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 pointer-events-none z-10 flex items-center justify-center">
        <div className="w-5 h-0.5 bg-white/70 absolute"></div>
        <div className="h-5 w-0.5 bg-white/70 absolute"></div>
      </div>
      
      {!isLocked && (
        <div 
          className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-black/70 backdrop-blur-md cursor-pointer"
          onClick={() => controlsRef.current?.lock()}
        >
          <div className="minecraft-btn p-12 text-center space-y-8 animate-in fade-in zoom-in duration-300">
            <div className="space-y-1">
               <h2 className="text-5xl vt323 text-white">BLOCKKKKKY CRAFT</h2>
               <p className="vt323 text-lg text-white/40 uppercase tracking-[0.3em]">Seed: {roomId}</p>
            </div>
            
            <div className="space-y-4">
              <p className="vt323 text-xl text-[#4eeded] animate-pulse">Connected as {user}</p>
              <p className="vt323 text-sm text-white/60">Players in this Sector: {playerCount}</p>
            </div>

            <p className="vt323 text-lg uppercase tracking-widest text-white animate-bounce mt-4">Click to Spawn</p>
            
            <div className="pt-6 border-t-4 border-black/20 grid grid-cols-2 gap-x-8 gap-y-2 text-left opacity-60">
              <span className="vt323 text-sm">WASD - MOVE</span>
              <span className="vt323 text-sm">L-CLICK - BREAK</span>
              <span className="vt323 text-sm">SPACE - JUMP</span>
              <span className="vt323 text-sm">R-CLICK - PLACE</span>
            </div>
          </div>
        </div>
      )}

      {/* Chat */}
      <div className={`fixed left-4 bottom-32 w-72 h-[280px] z-50 transition-all duration-300 ${isLocked ? 'opacity-30 hover:opacity-100' : 'opacity-100'}`}>
        <Chat messages={messages} onSendMessage={handleSendMessage} />
      </div>

      <HUD 
        roomId={roomId} 
        activeSlot={activeSlot} 
        inventory={inventoryKeys.map(k => BLOCKS[k])} 
        onLeave={onLeave}
        playerCount={playerCount}
      />
    </div>
  );
};

export default WorldView;
