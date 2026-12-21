$.typer.options.highlightSpeed = 100;
$.typer.options.clearDelay = 500;
$('[data-typer-targets]').typer();
$('.hello a').hover(function() {
	$(this).addClass('no-blur');
	$('.hello span').addClass('blur');
	$('.hello a').not('.no-blur').addClass('blur');
	$('.title').addClass('blur');
}, function() {
	$('.hello span').removeClass('blur');
	$('.hello a').removeClass('blur');
	$('.title').removeClass('blur');
	$(this).removeClass('no-blur');
});