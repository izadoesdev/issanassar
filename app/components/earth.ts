// One textured disk. Invert the same orthographic projection used for the pins.
const fragment = `#version 300 es
precision highp float;
uniform sampler2D photo;
uniform vec3 camera;
uniform vec2 size;
out vec4 color;
void main() {
  vec2 p = (gl_FragCoord.xy - size * .5) / camera.z;
  float r = length(p);
  float sun = max(0., dot(p, vec2(-.65,.76)));
  vec3 sky = mix(vec3(.11,.34,.66), vec3(.6,.85,1.), sun);
  if (r > 1.) {
    float halo = exp(-(r - 1.) * 21.) * (.28 + .65 * sun);
    color = vec4(sky, halo);
    return;
  }
  float z = sqrt(1. - r*r);
  float y = p.y*cos(camera.y) + z*sin(camera.y);
  float x = z*cos(camera.y) - p.y*sin(camera.y);
  vec2 uv = vec2(.5 + (atan(p.x, x) + camera.x) / 6.2831853,
                 .5 - asin(clamp(y,-1.,1.)) / 3.14159265);
  // The lower half holds the high-resolution 14–54°E, 20–40°N inset.
  vec2 closeup = (vec2(fract(uv.x) * 360. - 194., uv.y * 180. - 50.)) / vec2(40.,20.);
  vec2 edge = min(closeup,1. - closeup);
  float blend = smoothstep(0., .06, min(edge.x, edge.y));
  vec3 globe = texture(photo, uv * vec2(1.,.5)).rgb;
  vec3 detail = texture(photo, vec2(closeup.x, .5 + .5 * closeup.y)).rgb;
  vec3 earth = mix(globe, detail, blend);
  earth = earth * vec3(1.35, 1.32, 1.35) + vec3(.01,.027,.065);
  earth += sky * (pow(1.-z, 3.) * (.56 + sun) + .14 * sun);
  color = vec4(earth, 1.);
}`;

export type View = { lng: number; lat: number; zoom: number };

export function createEarth(
	canvas: HTMLCanvasElement,
	image: HTMLImageElement
) {
	const gl = canvas.getContext("webgl2", {
		premultipliedAlpha: false,
		antialias: false,
	});
	if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < image.naturalWidth) {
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
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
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
