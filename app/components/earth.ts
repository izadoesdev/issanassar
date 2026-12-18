import { geoEquirectangular, geoPath } from "d3-geo";
import type { MultiPolygon, Polygon } from "geojson";

// Project the coastlines once. The screen-space dither stays still as land moves.
const fragment = `#version 300 es
precision highp float;
uniform sampler2D land;
uniform vec3 camera;
uniform vec2 size;
out vec4 color;

const float bayer[16] = float[16](
   0., 8., 2.,10.,
  12., 4.,14., 6.,
   3.,11., 1., 9.,
  15., 7.,13., 5.
);
void main() {
  vec2 p = (gl_FragCoord.xy - size * .5) / camera.z;
  float r = length(p);
  if (r > 1.) {color = vec4(0.); return;}
  float z = sqrt(max(0.,1.-r*r));
  float y = p.y*cos(camera.y) + z*sin(camera.y);
  float x = z*cos(camera.y) - p.y*sin(camera.y);
  vec2 angle = vec2(atan(p.x, x) + camera.x, asin(clamp(y,-1.,1.)));
  vec2 uv = vec2(.5) + angle / vec2(6.2831853,-3.14159265);
  float continent = texture(land,uv).r;

  ivec2 pixel = ivec2(gl_FragCoord.xy / 3.) % 4;
  float threshold = (bayer[pixel.x + 4*pixel.y]+.5)/16.;
  float level = clamp(.43 + dot(vec3(p,z),vec3(-.35,.32,.16)), .14,.93);
  float ink = step(threshold,level);
  vec3 paper = vec3(.06,.085,.09);
  vec3 water = paper + vec3(.055,.08,.075)*ink;
  vec2 lines = abs(sin(angle*9.));
  vec2 grid = 1. - smoothstep(vec2(0.),max(fwidth(lines)*1.4,vec2(.001)),lines);
  water += vec3(.10,.14,.13) * max(grid.x,grid.y) * z;
  vec3 terrain = vec3(.11,.20,.19) + ink*vec3(.51,.67,.56);
  vec3 rgb = mix(water, terrain, continent);
  float edge = smoothstep(0.,2., (1.-r)*camera.z);
  color = vec4(mix(vec3(.47,.68,.58),rgb,edge),1.);
}`;

export type View = { lng: number; lat: number; zoom: number };

function drawLand(countries: (Polygon | MultiPolygon)[]) {
	const map = document.createElement("canvas");
	map.width = 3072;
	map.height = map.width / 2;
	const context = map.getContext("2d", { alpha: false });
	if (!context) {
		return null;
	}
	const paint = geoPath(
		geoEquirectangular()
			.translate([map.width / 2, map.height / 2])
			.scale(map.width / (2 * Math.PI)),
		context
	);
	context.fillStyle = "#fff";
	context.strokeStyle = "#555";
	context.lineWidth = 0.8;
	for (const country of countries) {
		context.beginPath();
		paint(country);
		context.fill();
		context.stroke();
	}
	return map;
}

export function createEarth(
	canvas: HTMLCanvasElement,
	countries: (Polygon | MultiPolygon)[]
) {
	const gl = canvas.getContext("webgl2", {
		premultipliedAlpha: false,
		antialias: false,
	});
	if (!gl) {
		return null;
	}
	const image = drawLand(countries);
	if (!image || gl.getParameter(gl.MAX_TEXTURE_SIZE) < image.width) {
		return null;
	}
	const program = gl.createProgram();
	if (!program) {
		return null;
	}
	const shader = (type: number, source: string) => {
		const stage = gl.createShader(type);
		if (!stage) {
			return;
		}
		gl.shaderSource(stage, source);
		gl.compileShader(stage);
		gl.attachShader(program, stage);
		gl.deleteShader(stage);
	};
	shader(
		gl.VERTEX_SHADER,
		`#version 300 es
	void main(){
	  vec2 p=vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
	  gl_Position=vec4(p,0.,1.);
	}`
	);
	shader(gl.FRAGMENT_SHADER, fragment);
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
		gl.deleteProgram(program);
		return null;
	}
	// biome-ignore lint/correctness/useHookAtTopLevel: WebGL context method.
	gl.useProgram(program);
	const texture = gl.createTexture();
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, image);
	gl.generateMipmap(gl.TEXTURE_2D);
	const camera = gl.getUniformLocation(program, "camera");
	gl.uniform2f(
		gl.getUniformLocation(program, "size"),
		canvas.width,
		canvas.height
	);
	const radians = Math.PI / 180;
	return {
		draw({ lng, lat, zoom }: View) {
			gl.uniform3f(
				camera,
				lng * radians,
				lat * radians,
				(zoom * canvas.height * 161) / 370
			);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		},
		dispose() {
			gl.deleteTexture(texture);
			gl.deleteProgram(program);
		},
	};
}
