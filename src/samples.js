export default [
String.raw`### Travelling-wave reduction of KdV

Let $u(x,t)=f(\xi)$, where $\xi=x-ct$ and $c>0$.
Assume that $f\in C^3(\mathbb R)$.

The KdV equation

$$
u_t+6uu_x+u_{xxx}=0
$$

reduces to

$$
-cf'+6ff'+f'''=0.
$$

Integrating with respect to $\xi$, we obtain
$f''-cf+3f^2=C$, where $C$ is a constant.`,
String.raw`### Algebra · 群作用

Let $G$ act on $X$ and $x\in X$.

**Example.** 取 $X=\mathbb R^2$，考虑旋转矩阵

$$\begin{pmatrix}0&-1\\1&0\end{pmatrix}$$

Its square is $-I$, so its order is $4$.`,
String.raw`### The Cauchy–Schwarz inequality

For real vectors $x,y\in\mathbb R^n$, we claim

$$\left(\sum_i x_i y_i\right)^2\leq \sum_i x_i^2\sum_i y_i^2.$$

**Proof by completing the square.**

1. If $y=0$, both sides vanish.
2. Otherwise set $a=\langle x,y\rangle/\|y\|^2$.
3. Expand the squared distance from $x$ to $ay$.

By bilinearity and symmetry,

$$0\leq\|x-ay\|^2=\langle x,x\rangle-2a\langle x,y\rangle+a^2\langle y,y\rangle=\|x\|^2-\frac{\langle x,y\rangle^2}{\|y\|^2}.$$

Multiplication by the positive number $\|y\|^2$ gives

$$\langle x,y\rangle^2\leq\|x\|^2\|y\|^2.$$

**Equality.** The distance vanishes precisely when $x=ay$. Including the zero case, equality means the two vectors are linearly dependent.

**Geometric interpretation.** The projection of $x$ onto a line has length at most $\|x\|$. For nonzero vectors this also gives $|\cos\theta|\leq1$.`]
