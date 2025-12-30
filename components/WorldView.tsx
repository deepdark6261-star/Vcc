
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls';
import { BlockType, InventoryItem, ChatMessage } from '../types';
import HUD from './HUD';
import Chat from './Chat';
import MobileControls from './MobileControls';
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
  
  // Mobile Control State
  const joystickRef = useRef({ x: 0, y: 0 });
  const [isTouchDevice, setIsTouchDevice] = useState(false);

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
    setMessages(prev => [...prev.slice(-12), newMessage]);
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

  const handleAction = (type: 'break' | 'place') => {
    if (!sceneRef.current || !cameraRef.current) return;
    
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(0,0), cameraRef.current);
    const intersects = raycaster.intersectObjects(sceneRef.current.children);
    const valid = intersects.filter(i => !i.object.parent?.name && i.object.type === 'Mesh');

    if (valid.length > 0) {
      const intersect = valid[0];
      if (type === 'break') {
        removeBlock(intersect.object.position);
      } else {
        const pos = intersect.object.position.clone().add(intersect.face!.normal);
        createBlock([pos.x, pos.y, pos.z], inventoryKeys[activeSlot]);
      }
    }
  };

  const removeBlock = (pos: THREE.Vector3, silent = false) => {
    const key = `${Math.floor(pos.x)},${Math.floor(pos.y)},${Math.floor(pos.z)}`;
    const block = blocksMapRef.current.get(key);
    if (block && sceneRef.current) {
      sceneRef.current.remove(block);
      blocksMapRef.current.delete(key);
      if (!silent) {
        channelRef.current?.postMessage({ 
          type: 'BLOCK_BREAK', 
          pos: [block.position.x, block.position.y, block.position.z] 
        });
      }
    }
  };

  const createBlock = (pos: [number, number, number], type: BlockType, silent = false) => {
    const key = `${Math.floor(pos[0])},${Math.floor(pos[1])},${Math.floor(pos[2])}`;
    if (blocksMapRef.current.has(key)) return;

    const material = new THREE.MeshLambertMaterial({ color: BLOCKS[type].color });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material);
    mesh.position.set(Math.floor(pos[0]), Math.floor(pos[1]), Math.floor(pos[2]));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (sceneRef.current) sceneRef.current.add(mesh);
    blocksMapRef.current.set(key, mesh);

    if (!silent) {
      channelRef.current?.postMessage({ 
        type: 'BLOCK_PLACE', 
        pos: [mesh.position.x, mesh.position.y, mesh.position.z], 
        blockType: type 
      });
    }
  };

  useEffect(() => {
    setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
    
    if (!containerRef.current) return;

    // SCENE SETUP
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x74ccf4);
    scene.fog = new THREE.Fog(0x74ccf4, 15, 70);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(5, 5, 5);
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

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const sun = new THREE.DirectionalLight(0xffffff, 1.0);
    sun.position.set(20, 100, 20);
    sun.castShadow = true;
    scene.add(sun);

    // NAME TAG HELPER
    const createNameTag = (text: string) => {
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      if (!context) return new THREE.Sprite();
      canvas.width = 256; canvas.height = 64;
      context.fillStyle = 'rgba(0,0,0,0.5)';
      context.fillRect(0, 0, 256, 64);
      context.font = 'bold 32px monospace';
      context.fillStyle = 'white';
      context.textAlign = 'center';
      context.fillText(text, 128, 44);
      const texture = new THREE.CanvasTexture(canvas);
      const spriteMaterial = new THREE.SpriteMaterial({ map: texture });
      const sprite = new THREE.Sprite(spriteMaterial);
      sprite.scale.set(1.5, 0.4, 1);
      sprite.position.y = 1.8;
      return sprite;
    };

    // PLAYER AVATAR CREATION
    const createPlayerAvatar = (name: string) => {
      const group = new THREE.Group();
      group.add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.2, 0.4), new THREE.MeshLambertMaterial({ color: 0x3366ff })));
      group.children[0].position.y = 0.6;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshLambertMaterial({ color: 0xffcc99 }));
      head.position.y = 1.45;
      group.add(head);
      group.add(createNameTag(name));
      scene.add(group);
      return group;
    };

    // MULTIPLAYER SYNC
    const channel = new BroadcastChannel(`blockkkkky_v3_${roomId}`);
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
            addMessage("System", `${data.user} entered the seed.`, false);
          }
          p.position.set(data.pos.x, data.pos.y - 1.6, data.pos.z);
          p.rotation.y = data.rot;
          break;
        case 'BLOCK_PLACE': createBlock(data.pos, data.blockType, true); break;
        case 'BLOCK_BREAK': removeBlock(new THREE.Vector3(data.pos[0], data.pos[1], data.pos[2]), true); break;
        case 'CHAT': addMessage(data.sender, data.text, data.isAI || false); break;
        case 'HANDSHAKE':
          channel.postMessage({ type: 'MOVE', user, pos: camera.position, rot: camera.rotation.y });
          const currentWorld = Array.from(blocksMapRef.current.entries()).map(([key, mesh]) => ({
            pos: [mesh.position.x, mesh.position.y, mesh.position.z],
            type: (mesh.material as THREE.MeshLambertMaterial).color.getHex()
          }));
          channel.postMessage({ type: 'WORLD_SYNC', world: currentWorld });
          break;
        case 'WORLD_SYNC':
          data.world.forEach((b: any) => {
            const type = Object.keys(BLOCKS).find(k => parseInt(BLOCKS[k as BlockType].color.replace('#','0x')) === b.type) as BlockType || 'stone';
            createBlock(b.pos, type, true);
          });
          break;
        case 'LEAVE':
          const leavingPlayer = otherPlayersRef.current.get(data.user);
          if (leavingPlayer) {
            scene.remove(leavingPlayer);
            otherPlayersRef.current.delete(data.user);
            setPlayerCount(otherPlayersRef.current.size + 1);
            addMessage("System", `${data.user} disconnected.`, false);
          }
          break;
      }
    };
    channel.postMessage({ type: 'HANDSHAKE', user });

    // WORLD GEN
    for (let x = -10; x < 10; x++) {
      for (let z = -10; z < 10; z++) {
        createBlock([x, 0, z], 'grass', true);
        if (Math.random() > 0.98) createBlock([x, 1, z], 'wood', true);
      }
    }

    // DESKTOP INPUT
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
    window.addEventListener('mousedown', (e) => {
      if (!controls.isLocked) return;
      handleAction(e.button === 0 ? 'break' : 'place');
    });

    // GAME LOOP
    const velocity = new THREE.Vector3();
    const clock = new THREE.Clock();
    let lastSync = 0;
    let jumpVelocity = 0;
    const gravity = 18;

    const animate = () => {
      requestAnimationFrame(animate);
      const delta = clock.getDelta();
      
      if (controls.isLocked || isTouchDevice) {
        const speed = 12;
        velocity.set(0, 0, 0);

        // Combined Keyboard + Joystick
        const finalForward = (moveForward ? 1 : 0) + (moveBackward ? -1 : 0) + joystickRef.current.y;
        const finalRight = (moveRight ? 1 : 0) + (moveLeft ? -1 : 0) + joystickRef.current.x;

        if (finalForward !== 0) velocity.z += finalForward * speed * delta;
        if (finalRight !== 0) velocity.x += finalRight * speed * delta;

        // Gravity and Jumping
        if (moveUp) jumpVelocity = 8;
        jumpVelocity -= gravity * delta;
        camera.position.y += jumpVelocity * delta;
        
        if (camera.position.y < 1.6) {
          camera.position.y = 1.6;
          jumpVelocity = 0;
        }

        controls.moveRight(velocity.x);
        controls.moveForward(velocity.z);

        const now = Date.now();
        if (now - lastSync > 40) {
          channel.postMessage({ type: 'MOVE', user, pos: camera.position, rot: camera.rotation.y });
          lastSync = now;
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
      window.removeEventListener('resize', handleResize);
      channel.postMessage({ type: 'LEAVE', user });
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
      
      {!isLocked && !isTouchDevice && (
        <div 
          className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-black/70 backdrop-blur-md cursor-pointer"
          onClick={() => controlsRef.current?.lock()}
        >
          <div className="minecraft-btn p-10 text-center space-y-6 animate-in fade-in zoom-in duration-300 max-w-lg">
             <h2 className="text-5xl vt323 text-white">BLOCKKKKKY CRAFT</h2>
             <p className="vt323 text-2xl text-white animate-bounce">Click to Wake Up</p>
          </div>
        </div>
      )}

      {/* Touch UI */}
      {isTouchDevice && (
        <MobileControls 
          onMove={(x, y) => { joystickRef.current = { x, y }; }}
          onJump={() => { 
            if (cameraRef.current && cameraRef.current.position.y <= 1.61) {
              // Manual jump trigger logic could be exposed, 
              // but here we just simulate the space key behavior via state if needed
            }
          }}
          onAction={handleAction}
        />
      )}

      {/* Chat HUD */}
      <div className={`fixed left-6 bottom-36 w-80 h-[260px] z-50 transition-all duration-300 ${isLocked ? 'opacity-20 hover:opacity-100' : 'opacity-100'} ${isTouchDevice ? 'hidden sm:block' : ''}`}>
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
